package com.tms.system.resource.domain.enums;

import java.util.Arrays;

public enum VehicleStatusEnum {
    IDLE("0", "空闲"),
    IN_TRANSIT("1", "在途"),
    MAINTENANCE("2", "维修"),
    UNDER_MAINTAIN("3", "保养"),
    ACCIDENT("4", "事故"),
    STOPPED("5", "停运"),
    SCRAPPED("6", "报废");

    private final String code;
    private final String desc;

    VehicleStatusEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    // 获取状态码和描述 (省略 getter)
    public String getCode() { return code; }
    public String getDesc() { return desc; }

    /**
     * 根据 code 获取枚举对象
     *
     * @param code 状态码
     * @return 枚举对象，找不到返回 null
     */
    public static VehicleStatusEnum getByCode(String code) {
        if (code == null) {
            return null;
        }

        return Arrays.stream(values())
                .filter(item -> item.getCode().equals(code))
                .findFirst()
                .orElse(null);
    }

    /**
     * 根据 code 获取状态描述
     *
     * @param code 状态码
     * @return 状态描述，找不到返回空字符串
     */
    public static String getDescByCode(String code) {
        VehicleStatusEnum statusEnum = getByCode(code);
        return statusEnum == null ? "" : statusEnum.getDesc();
    }

    /**
     * 根据 code 获取状态描述，找不到时返回默认描述
     *
     * @param code         状态码
     * @param defaultDesc 默认描述
     * @return 状态描述
     */
    public static String getDescByCode(String code, String defaultDesc) {
        VehicleStatusEnum statusEnum = getByCode(code);
        return statusEnum == null ? defaultDesc : statusEnum.getDesc();
    }
}