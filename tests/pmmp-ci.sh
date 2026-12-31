#!/usr/bin/env bash
set -euo pipefail
root="$(pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"
curl --fail --retry 2 -L https://github.com/pmmp/PHP-Binaries/releases/download/pm5-php-8.2-latest/PHP-8.2-Linux-x86_64-PM5.tar.gz -o php.tgz
curl --fail --retry 2 -L https://github.com/pmmp/PocketMine-MP/releases/download/5.44.3/PocketMine-MP.phar -o PocketMine-MP.phar
echo '000fc605878d24be3d6faa6991c0d3a39ae90a0f9ff24d9f4e4722ef823082fc  php.tgz' | sha256sum -c
echo 'd8b4d87a64124d83659f629c87d6a8e0e142192f6c719fe4684272ff44105539  PocketMine-MP.phar' | sha256sum -c
tar xzf php.tgz
extdir="$(find "$work/bin/php7/lib/php/extensions/" -name opcache.so -printf '%h' -quit)"
test -n "$extdir"
sed -i "1i extension_dir=$extdir" bin/php7/bin/php.ini
cd "$root"
node tests/offline.js "$work/bin/php7/bin/php" "$work/PocketMine-MP.phar"
node tests/overhead.js "$work/bin/php7/bin/php" "$work/PocketMine-MP.phar" build/PocketMonitorAgent.phar 15
curl --fail --retry 2 -L https://github.com/pmmp/PocketMine-MP/releases/download/5.40.0/PocketMine-MP.phar -o "$work/older.phar"
echo "6f0558b08742483d3c8c529e8e88adddbbbd3f98389d80a6f009e5bc4f889f55  $work/older.phar" | sha256sum -c
node tests/overhead.js "$work/bin/php7/bin/php" "$work/older.phar" build/PocketMonitorAgent.phar 10
# Guard the lowest accepted API and the middle of the series on every build.
PM_PHP="$work/bin/php7/bin/php" PM_CHECK_SEED=1 PM_LEGACY=1 bash tests/pmmp-matrix.sh 5.0.0
PM_PHP="$work/bin/php7/bin/php" PM_LEGACY=0 bash tests/pmmp-matrix.sh 5.20.0
