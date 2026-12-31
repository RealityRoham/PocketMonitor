<?php
declare(strict_types=1);
namespace PocketMonitor;

use pocketmine\event\player\{PlayerChatEvent,PlayerJoinEvent,PlayerQuitEvent,PlayerDeathEvent};
use pocketmine\world\World;
use pocketmine\item\StringToItemParser;

trait Operations{
    private array $history = [], $muted = [], $queries = [], $atlas = [], $sessions = [];
    private string $inspect = '';
    private ?array $preview=null;
    private string $previewState='idle';
    private int $previewAfter=0;
    public function finishPreview(mixed $result) : void{
        $this->preview=is_array($result)?$result:null;
        $this->previewState=is_array($result)?'ready':'failed';
    }
    private int $cursor = 0;

    private function record(string $kind, string $name, string $text = '') : void{
        if(!is_file($this->dir.'allow-control')) return;
        $this->history[] = [time(),$kind,$name,mb_substr($text,0,180)];
        if(count($this->history)>150) array_shift($this->history);
    }
    public function onJoin(PlayerJoinEvent $e) : void{
        $n=$e->getPlayer()->getName();
        $this->sessions[$n]=time();
        $this->record('join',$n);
    }
    public function onQuit(PlayerQuitEvent $e) : void{
        $n=$e->getPlayer()->getName();
        unset($this->sessions[$n]);
        $this->record('quit',$n);
    }
    public function onDeath(PlayerDeathEvent $e) : void{
        $this->record('death',$e->getPlayer()->getName());
    }
    public function onChat(PlayerChatEvent $e) : void{
        $n=$e->getPlayer()->getName();
        if(isset($this->muted[strtolower($n)])){
            $e->cancel();
            $e->getPlayer()->sendMessage('Chat muted');
            return;
        }
        $this->record('chat',$n,$e->getMessage());
    }
    // Cooperating plugins supply operation labels only. Never pass SQL or values.
    public function observeQuery(string $engine, string $label, float $ms) : void{
        if(!in_array($engine,['SQLite','MySQL'],true) || !is_finite($ms) || $ms<0 || !preg_match('/^[a-zA-Z0-9._-]{1,60}$/D',$label)) return;
        $this->queries[]=[time(),$engine,$label,round($ms,3)];
        if(count($this->queries)>100) array_shift($this->queries);
    }
    private function operate(array $a) : bool{
        $sv=$this->getServer();
        $action=$a['op']??'';
        $name=trim((string)($a['name']??''));
        $text=trim(mb_substr((string)($a['text']??''),0,180));
        if($action==='seed'){
            $w=$sv->getWorldManager()->getDefaultWorld();
            if(!$w || $this->previewState==='working' || time()<$this->previewAfter) return false;
            $spawn=$w->getSpawnLocation();
            $sv->getAsyncPool()->submitTask(new SeedPreview($w->getSeed(),$spawn->getFloorX()>>4,$spawn->getFloorZ()>>4,$this));
            $this->previewState='working';
            $this->previewAfter=time()+60;
            return true;
        }
        if($action==='announce'  && $text!==''){
            $sv->broadcastMessage('[Admin] '.$text);
        }else{
            if(!preg_match('/^[a-zA-Z0-9_ ]{1,32}$/D',$name)) return false;
            $p=$sv->getPlayerExact($name);
            $key=strtolower($name);
            switch($action){
                case 'inspect': $this->inspect=$name; return $p!==null;
                case 'kick': return $p?->kick($text)??false;
                case 'ban': $sv->getNameBans()->addBan($name,$text,null,'PocketMonitor'); $p?->kick($text); break;
                case 'pardon': $sv->getNameBans()->remove($name); break;
                case 'mute': $this->muted[$key]=true; break;
                case 'unmute': unset($this->muted[$key]); break;
                case 'slot':
                    $slot=$a['slot']??-1; $count=$a['count']??0;
                    if(!$p || !is_int($slot) || $slot<0 || $slot>35 || !is_int($count)) return false;
                    $inventory=$p->getInventory();
                    if($text==='air') $inventory->clear($slot);
                    else{
                        $item=StringToItemParser::getInstance()->parse($text);
                        if(!$item || $count<1 || $count>$item->getMaxStackSize()) return false;
                        $inventory->setItem($slot,$item->setCount($count));
                    }
                    $this->inspect=$name;
                    break;
                default: return false;
            }
        }
        $this->record($action,$name,$text);
        return true;
    }
    private function extras() : array{
        $sv=$this->getServer();
        $w=$sv->getWorldManager()->getDefaultWorld();
        $map=null;
        if($w){
            $chunks=$w->getLoadedChunks();
            if($this->cursor>=count($chunks)) $this->cursor=0;
            $budget=hrtime(true)+1500000;
            foreach(array_slice($chunks,$this->cursor,12,true) as $hash=>$chunk){
                World::getXZ($hash,$x,$z);
                $heights=[];
                foreach([2,6,10,14] as $i) foreach([2,6,10,14] as $j) $heights[]=$chunk->getHighestBlockAt($i,$j)??-64;
                $this->atlas[$hash]=[$x,$z,$heights]; ++$this->cursor;
                if(count($this->atlas)>1024) unset($this->atlas[array_key_first($this->atlas)]);
                if(hrtime(true)>$budget) break;
            }
            $map=['seed'=>(string)$w->getSeed(),'name'=>$w->getFolderName(),'tiles'=>array_values($this->atlas),'preview'=>$this->preview,'status'=>$this->previewState];
        }
        $details=$items=[];
        foreach($sv->getOnlinePlayers() as $p){
            if(count($details)>=250) break;
            $v=$p->getPosition(); $n=$p->getName();
            $details[]=[$n,$p->getWorld()->getFolderName(),$v->getFloorX(),$v->getFloorY(),$v->getFloorZ(),$p->getHealth(),$p->getHungerManager()->getFood(),time()-($this->sessions[$n]??time()),isset($this->muted[strtolower($n)])];
            if($this->inspect===$n) foreach($p->getInventory()->getContents() as $slot=>$item) $items[]=[$slot,mb_substr($item->getName(),0,60),$item->getCount()];
        }
        return ['atlas'=>$map,'roster'=>$details,'inspected'=>$this->inspect,'slots'=>$items,'feed'=>$this->history,'queries'=>$this->queries];
    }
}
