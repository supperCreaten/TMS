package com.tms.system.system.domain.enums;

import lombok.Getter;

/**
 * 菜单类型。编码与库表、前端 MENU_TYPE 一致：0目录 1菜单 2按钮 3页面。
 *
 * @author tms
 */
@Getter
public enum MenuType {
    /** 目录：仅分组，不挂自身页面 */
    DIRECTORY("0", "目录"),
    /** 菜单：可落地页面 */
    MENU("1", "菜单"),
    /** 按钮：权限标识，不进路由树 */
    BUTTON("2", "按钮"),
    /** 页面：隐藏子页面 */
    PAGE("3", "页面");

    /**
     * -- GETTER --
     * 类型编码
     */
    private final String code;
    /**
     * -- GETTER --
     * 类型中文
     */
    private final String info;

    MenuType(String code, String info) {
        this.code = code;
        this.info = info;
    }

    /** 是否为该类型 */
    public boolean matches(String code) {
        return this.code.equals(code);
    }

    /**
     * 按编码解析枚举，未知码返回 null
     */
    public static MenuType fromCode(String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        String value = code.trim();
        for (MenuType type : values()) {
            if (type.code.equals(value)) {
                return type;
            }
        }
        return null;
    }

    /**
     * 按编码取中文，未知码返回原值
     */
    public static String getInfoByCode(String code) {
        MenuType type = fromCode(code);
        return type != null ? type.info : code;
    }
}
