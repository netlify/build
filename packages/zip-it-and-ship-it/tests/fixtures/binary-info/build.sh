#!/usr/bin/env sh
# Builds the binaries in this directory. Needs zig (0.16.0) and Docker.
set -eu
cd "$(dirname "$0")"

build_c() {
  zig cc -target "$1" -Os -s main.c -o "$2"
}

build_c x86_64-linux-musl linux-amd64
build_c aarch64-linux-musl linux-arm64
build_c x86-linux-musl linux-x86
build_c arm-linux-musleabi linux-arm
build_c x86_64-macos darwin-amd64
build_c aarch64-macos darwin-arm64
build_c x86_64-windows-gnu windows-amd64.exe
build_c x86-windows-gnu windows-x86.exe
build_c aarch64-windows-gnu windows-arm64.exe
rm -f ./*.pdb ./*.lib

# A Rust binary without a symbol table.
docker run --rm --platform linux/amd64 -v "$PWD:/work" -w /work rust:alpine \
  rustc -C opt-level=z -C strip=symbols -o rust-stripped main.rs
