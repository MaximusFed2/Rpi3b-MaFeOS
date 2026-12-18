MAFE_SHELL_VERSION = 1.0
MAFE_SHELL_SITE = $(BR2_EXTERNAL_MAFE_OS_PATH)/../shell
MAFE_SHELL_SITE_METHOD = local
MAFE_SHELL_LICENSE = MIT
MAFE_SHELL_LICENSE_FILES = LICENSE

define MAFE_SHELL_BUILD_CMDS
	$(TARGET_MAKE_ENV) $(MAKE) -C $(@D) CC="$(TARGET_CC)" CFLAGS="$(TARGET_CFLAGS) -Isrc"
endef

define MAFE_SHELL_INSTALL_TARGET_CMDS
	$(INSTALL) -D -m 0755 $(@D)/mafe-shell $(TARGET_DIR)/usr/bin/mafe-shell
	$(INSTALL) -D -m 0755 $(@D)/mafe-native-demo $(TARGET_DIR)/usr/bin/mafe-native-demo
	$(INSTALL) -D -m 0755 $(BR2_EXTERNAL_MAFE_OS_PATH)/../tools/mafe-steam-bridge \
		$(TARGET_DIR)/usr/bin/mafe-steam-bridge
	$(INSTALL) -d -m 0755 $(TARGET_DIR)/usr/share/mafeos/plugins
	$(INSTALL) -D -m 0644 $(BR2_EXTERNAL_MAFE_OS_PATH)/buildroot/rootfs-overlay/usr/share/mafeos/plugins/retroarch.plugin \
		$(TARGET_DIR)/usr/share/mafeos/plugins/retroarch.plugin
	$(INSTALL) -D -m 0644 $(BR2_EXTERNAL_MAFE_OS_PATH)/buildroot/rootfs-overlay/usr/share/mafeos/plugins/native.plugin \
		$(TARGET_DIR)/usr/share/mafeos/plugins/native.plugin
	$(INSTALL) -D -m 0644 $(BR2_EXTERNAL_MAFE_OS_PATH)/buildroot/rootfs-overlay/usr/share/mafeos/plugins/steam.plugin \
		$(TARGET_DIR)/usr/share/mafeos/plugins/steam.plugin
endef

$(eval $(generic-package))
