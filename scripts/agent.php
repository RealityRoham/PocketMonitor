<?php
declare(strict_types=1);
chdir(dirname(__DIR__));
@mkdir('build');
$path='build/PocketMonitorAgent.phar';
if(file_exists($path)) unlink($path);
$p=new Phar($path);
$p->startBuffering();
$p->setStub("<?php __HALT_COMPILER();");
$p->buildFromDirectory(realpath('agent/PocketMonitorAgent'),'/\.(yml|php)$/');
$p->setSignatureAlgorithm(Phar::SHA256);
$p->stopBuffering();
if(!isset($p['plugin.yml'],$p['src/PocketMonitor/Agent.php'])) exit(1);
