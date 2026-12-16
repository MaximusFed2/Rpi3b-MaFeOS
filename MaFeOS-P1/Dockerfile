# Сборка прошивки MaFe OS без установки Linux и Buildroot на Windows
FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      build-essential git wget cpio unzip rsync bc file libssl-dev ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY . /mafeos
WORKDIR /mafeos
RUN chmod +x scripts/*.sh tools/mafe-steam-bridge

CMD ["/bin/sh", "-c", "/mafeos/scripts/build.sh && cp -av /mafeos/output /output 2>/dev/null || true"]
