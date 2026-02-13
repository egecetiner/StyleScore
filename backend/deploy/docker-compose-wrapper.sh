#!/bin/bash
docker run --rm \
    -v /var/run/docker.sock:/var/run/docker.sock \
    -v "$PWD:$PWD" \
    -v "/home/stylescore/docker-config:/root/.docker" \
    -w="$PWD" \
    docker/compose:latest "$@"
