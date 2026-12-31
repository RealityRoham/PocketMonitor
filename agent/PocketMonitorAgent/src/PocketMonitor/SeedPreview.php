<?php
declare(strict_types=1);
namespace PocketMonitor;

use pocketmine\scheduler\AsyncTask;
use pocketmine\world\SimpleChunkManager;
use pocketmine\world\World;
use pocketmine\world\format\Chunk;
use pocketmine\world\generator\normal\Normal;

final class SeedPreview extends AsyncTask{
    public function __construct(private int $seed, private int $centerX, private int $centerZ, Agent $owner){
        $this->storeLocal("owner",$owner);
    }
    public function onRun() : void{
        try{
            $manager=new SimpleChunkManager(World::Y_MIN,World::Y_MAX);
            $normal=new Normal($this->seed,"");
            $out=[];
            for($x=$this->centerX-8;$x<$this->centerX+8;++$x){
                for($z=$this->centerZ-8;$z<$this->centerZ+8;++$z){
                    $chunk=new Chunk([],false);
                    $manager->setChunk($x,$z,$chunk);
                    $normal->generateChunk($manager,$x,$z);
                    $heights=[];
                    foreach([2,6,10,14] as $i) foreach([2,6,10,14] as $j) $heights[]=$chunk->getHighestBlockAt($i,$j)??World::Y_MIN;
                    $out[]=[$x,$z,$heights];
                    $manager->cleanChunks();
                }
            }
            $this->setResult($out);
        }catch(\Throwable $error){
            $this->setResult(get_class($error));
        }
    }
    public function onCompletion() : void{
        $owner=$this->fetchLocal("owner");
        if($owner->isEnabled()) $owner->finishPreview($this->getResult());
    }
}
