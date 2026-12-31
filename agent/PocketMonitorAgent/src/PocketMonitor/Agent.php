<?php
declare(strict_types=1);

namespace PocketMonitor;

use pocketmine\plugin\PluginBase;
use pocketmine\scheduler\ClosureTask;
use pocketmine\timings\TimingsHandler;
use pocketmine\timings\TimingsRecord;

final class Agent extends PluginBase implements \pocketmine\event\Listener{
    use Operations;
    private string $dir;
    private string $key;
    private string $instance;
    private int $seq = 0;
    private int $profileEnd = 0;
    private int $benchEnd = 0;
    private int $cooldown = 0;
    private int $lastError = 0;
    private array $samples = [];
    private array $records = [];
    private array $result = [];
    private string $nonce = '';
    private int $lease = 0;
    private array $seen = [];

    protected function onEnable() : void{
        $this->dir = $this->getDataFolder();
        $this->instance = bin2hex(random_bytes(16));
        $path = $this->dir . 'pair.key';
        if(!is_file($path)){
            $this->write('pair.key', bin2hex(random_bytes(32)));
        }
        $this->key = trim((string) file_get_contents($path));
        if(!preg_match('/^[a-f0-9]{64}$/D', $this->key)){
            throw new \RuntimeException('Invalid pairing key');
        }
        $this->getServer()->getPluginManager()->registerEvents($this,$this);
        $this->getScheduler()->scheduleRepeatingTask(new ClosureTask(function() : void{
            try{
                $this->poll();
            }catch(\Throwable $e){
                if(time() - $this->lastError > 60){
                    $this->lastError = time();
                    $this->getLogger()->warning('Monitor I/O or sampling failed: ' . get_class($e));
                }
            }
        }), 10);
    }

    private function write(string $name, string $data) : void{
        $tmp = $this->dir . bin2hex(random_bytes(10)) . '.tmp';
        if(file_put_contents($tmp, $data) !== strlen($data)) throw new \RuntimeException('Write');
        chmod($tmp, 0600);
        if(!rename($tmp, $this->dir . $name)) throw new \RuntimeException('Rename');
    }

    private function poll() : void{
        $s = $this->getServer();
        $now = time();
        $previousNonce=$this->nonce;
        $file = $this->dir . 'request.json';
        clearstatcache(true, $file);
        if(is_file($file) && !is_link($file) && filesize($file) < 4096){
            $req = json_decode((string) file_get_contents($file), true);
            $body = $req['body'] ?? '';
            if(is_string($body) && hash_equals(hash_hmac('sha256','request:'.$body,$this->key), (string)($req['mac'] ?? ''))){
                $q = json_decode($body, true);
                if(($q['v'] ?? 0) === 1 && abs($now - ($q['ts'] ?? 0)) <= 6 &&
                    preg_match('/^[a-f0-9]{32}$/D', $q['nonce'] ?? '') && !isset($this->seen[$q['nonce']])){
                    $this->seen = array_filter($this->seen, static fn($at) => $at >= $now-15);
                    $this->nonce = $q['nonce'];
                    $this->seen[$this->nonce] = $now;
                    $this->lease = $now + 9;
                    if(($q['instance'] ?? '') === $this->instance && is_file($this->dir . 'allow-control')){
                        $this->action($q);
                    }
                }
            }
        }
        if($this->profileEnd > 0 && ($now >= $this->profileEnd || $this->lease < $now)){
            $this->collect();
            $this->endProfile();
        }
        if($this->benchEnd > 0){
            if($s->getTicksPerSecondAverage() < 18 || $now >= $this->benchEnd || $this->lease < $now || memory_get_usage(true) > 536870912){
                $this->benchEnd = 0;
            }else{
                $t = hrtime(true);
                $sum = 0;
                for($i = 1; $i <= 5000; ++$i) $sum += sqrt($i);
                $this->samples[] = [microtime(true), (hrtime(true)-$t)/1e6, $s->getTicksPerSecond(), memory_get_usage(true)];
            }
        }
        if($this->lease < $now){
            if($this->lease > 0 && is_file($this->dir . 'snapshot.json')) unlink($this->dir . 'snapshot.json');
            $this->lease = 0;
            return;
        }
        if($previousNonce===$this->nonce) return;
        $worlds = $players = $plugins = [];
        foreach($s->getWorldManager()->getWorlds() as $w){
            $worlds[] = [$w->getFolderName(), count($w->getPlayers()), count($w->getLoadedChunks()), count($w->getEntities())];
        }
        foreach($s->getOnlinePlayers() as $p){
            if(count($players) >= 500) break;
            $players[] = [$p->getName(), $p->getWorld()->getFolderName(), $p->getNetworkSession()->getPing()];
        }
        foreach($s->getPluginManager()->getPlugins() as $plugin){
            $d = $plugin->getDescription();
            $plugins[] = [$d->getName(), $d->getVersion(), $plugin->isEnabled(), implode(', ', $d->getAuthors()), implode(', ', $d->getDepend()), implode(', ', $d->getCompatibleApis())];
        }
        if($this->profileEnd && $this->seq % 4 === 0) $this->collect();
        $load = $s->getTickUsage();
        $state = [
            'v'=>1, 'agent'=>$this->getDescription()->getVersion(), 'instance'=>$this->instance,
            'nonce'=>$this->nonce, 'seq'=>++$this->seq, 'time'=>microtime(true), 'pid'=>getmypid(),
            'rx'=>$s->getNetwork()->getBandwidthTracker()->getReceive()->getTotalBytes(),
            'tx'=>$s->getNetwork()->getBandwidthTracker()->getSend()->getTotalBytes(),
            'tps'=>$s->getTicksPerSecond(), 'avg'=>$s->getTicksPerSecondAverage(), 'load'=>$load,
            'mspt'=>$load >= 100 && $s->getTicksPerSecond() > 0 ? 1000/$s->getTicksPerSecond() : $load/2,
            'php'=>memory_get_usage(true), 'peak'=>memory_get_peak_usage(true), 'online'=>count($s->getOnlinePlayers()),
            'limit'=>$s->getMaxPlayers(), 'worlds'=>$worlds, 'plugins'=>$plugins, 'players'=>$players,
            'info'=>['Software'=>$s->getName(), 'Version'=>$s->getPocketMineVersion(), 'API'=>$s->getApiVersion(),
                'PHP'=>PHP_VERSION,'OS'=>PHP_OS_FAMILY.' '.php_uname('m'),'Bind'=>$s->getIp().':'.$s->getPort(),
                'MOTD'=>$s->getMotd(), 'Default'=>$s->getWorldManager()->getDefaultWorld()?->getFolderName(),
                'Uptime (s)'=>(int)(microtime(true)-$s->getStartTime()),'Tick'=>$s->getTick()],
            'control'=>is_file($this->dir.'allow-control'), 'profiling'=>$this->profileEnd,
            'records'=>$this->records,'bench'=>$this->benchEnd,'samples'=>$this->samples,'result'=>$this->result
        ];
        if($state["control"]) $state += $this->extras();
        $body = json_encode($state, JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
        if(strlen($body) > 512000) throw new \OverflowException();
        $this->write('snapshot.json', json_encode(['body'=>$body,'mac'=>hash_hmac('sha256','snapshot:'.$body,$this->key)], JSON_THROW_ON_ERROR));
    }

    private function collect() : void{
        $rows = [];
        foreach(TimingsRecord::getAll() as $r){
            if(!$r->getCount()) continue;
            $rows[] = [$r->getGroup(), $r->getName(), $r->getCount(), round($r->getTotalTime()/1e6,4),
                round($r->getTotalTime()/1e6/$r->getCount(),5), round($r->getPeakTime()/1e6,4)];
            if(count($rows) >= 500) break;
        }
        usort($rows, static fn($a,$b)=>$b[3]<=>$a[3]);
        $this->records = $rows;
    }

    private function endProfile() : void{
        if($this->profileEnd) TimingsHandler::setEnabled(false);
        $this->profileEnd = 0;
    }

    private function action(array $q) : void{
        $cmd = $q['cmd'] ?? '';
        if($cmd === '') return;
        $ok = false;
        $wm = $this->getServer()->getWorldManager();
        $name = $q['world'] ?? '';
        if($cmd === 'manage' && is_array($name)){
            try{ $ok=$this->operate($name); }catch(\Throwable){ $ok=false; }
        }elseif($cmd === 'profile' && !TimingsHandler::isEnabled()){
            TimingsHandler::setEnabled();
            $this->profileEnd = time()+30;
            $this->records = [];
            $ok = true;
        }elseif($cmd === 'finish' && $this->profileEnd){
            $this->collect();
            $this->endProfile();
            $ok = true;
        }elseif($cmd === 'bench' && is_file($this->dir.'test-only') && time() > $this->cooldown){
            $this->benchEnd = time()+15;
            $this->cooldown = time()+60;
            $this->samples = [];
            $ok = true;
        }elseif($cmd === 'abort'){
            $this->benchEnd = 0;
            $ok = true;
        }elseif(in_array($cmd,['load','unload'],true) && preg_match('/^[\w -]{1,64}$/D',$name)){
            $world = $wm->getWorldByName($name);
            if($cmd === 'load' && !$world && $wm->isWorldGenerated($name)) $ok = $wm->loadWorld($name);
            if($cmd === 'unload' && $world && !$world->getPlayers() && $world !== $wm->getDefaultWorld()) $ok = $wm->unloadWorld($world);
        }
        $this->result = [$cmd,$ok,time()];
    }

    protected function onDisable() : void{
        $this->endProfile();
        if(isset($this->dir) && is_file($this->dir.'snapshot.json')) unlink($this->dir.'snapshot.json');
    }
}
