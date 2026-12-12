package com.tms.system.order.domain.vo;

import java.math.BigDecimal;
import lombok.Data;

/**
 * 订单货物信息返回
 */
@Data
public class TmsOrderCargoVo {
    /** 货物ID */
    private Long cargoId;

    /** 订单ID */
    private Long orderId;

    /** 序号 */
    private Integer sortNum;

    /** 货物名称 */
    private String cargoName;

    /** 货物类型 */
    private String cargoType;

    /** 货物类型中文 */
    private String cargoTypeText;

    /** 数量 */
    private BigDecimal quantity;

    /** 单位 */
    private String unit;

    /** 单位中文 */
    private String unitText;

    /** 重量kg */
    private BigDecimal weight;

    /** 车辆id */
    private String vehicleId;

    /** 运单ID。同一张运单上的货物共用一辆车、一名司机 */
    private Long waybillId;

    /** 需求车型 */
    private String reqVehicleType;

    /** 需求车长 */
    private String reqVehicleLength;

    /** 货物条数（汇总查询时） */
    private Integer cargoCount;

}
