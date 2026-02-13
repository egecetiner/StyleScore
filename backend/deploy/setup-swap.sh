#!/bin/bash
set -e

SWAPFILE="/mnt/stateful_partition/swapfile"

# Check if swap exists
if swapon --show | grep -q "$SWAPFILE"; then
    echo "✅ Swap already enabled"
    exit 0
fi

echo "▶ Setting up 2GB swap at $SWAPFILE..."

# Create swap file
sudo fallocate -l 2G $SWAPFILE
sudo chmod 600 $SWAPFILE
sudo mkswap $SWAPFILE
sudo swapon $SWAPFILE

# Note: fstab might not persist on COS in /etc, but swap stays active until reboot
# For persistence, add to startup-script

echo "✅ Swap enabled:"
free -h
