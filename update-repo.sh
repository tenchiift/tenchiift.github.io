#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

rm -f Packages Packages.bz2 Packages.gz
dpkg-scanpackages -m ./debs > Packages
bzip2 -k -f Packages
gzip -k -f Packages

echo "Updated Packages, Packages.bz2, and Packages.gz!"
