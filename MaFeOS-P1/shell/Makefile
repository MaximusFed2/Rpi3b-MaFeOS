CC ?= gcc
CFLAGS ?= -std=gnu11 -O2 -Wall -Wextra -Wno-unused-parameter -Isrc
SRCS := $(filter-out src/native-demo.c,$(wildcard src/*.c))
DEMO_SRC := src/native-demo.c
TARGET := mafe-shell
DEMO := mafe-native-demo

.PHONY: all check clean

all: $(TARGET) $(DEMO)

$(TARGET): $(SRCS) $(wildcard src/*.h)
	$(CC) $(CFLAGS) -o $@ $(SRCS)

$(DEMO): $(DEMO_SRC)
	$(CC) $(CFLAGS) -o $@ $<


# Проверка синтаксиса на хост-машине (без framebuffer и evdev-железа)
check:
	$(CC) $(CFLAGS) -fsyntax-only $(SRCS) $(DEMO_SRC)

clean:
	rm -f $(TARGET) $(DEMO) *.o
