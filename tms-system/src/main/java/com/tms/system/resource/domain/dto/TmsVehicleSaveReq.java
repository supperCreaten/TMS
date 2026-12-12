package com.tms.system.resource.domain.dto;

import java.math.BigDecimal;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.tms.common.core.domain.BaseEntity;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 车辆新增/修改
 * <p>审计字段继承自 BaseEntity，由 MyBatis 拦截器自动填充。</p>
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TmsVehicleSaveReq extends BaseEntity {
    private static final long serialVersionUID = 1L;

    /** 车辆ID */
    private Long vehicleId;

    /** 车辆编号（服务端生成） */
    @JsonIgnore
    private String vehicleNo;

    @NotBlank(message = "车牌号码不能为空")
    /** 车牌号码 */
    private String plateNo;

    @NotBlank(message = "车辆类型不能为空")
    /** 车辆类型 */
    private String vehicleType;

    @NotBlank(message = "车辆长度不能为空")
    /** 车辆长度 */
    private String vehicleLength;

    /** 核定载客 */
    private Integer ratedPassengers;

    @NotBlank(message = "车辆颜色不能为空")
    /** 车辆颜色 */
    private String vehicleColor;

    /** 车辆品牌 */
    private String vehicleBrand;

    /** 核载体积(m³) */
    private BigDecimal ratedVolume;

    /** 核载重量(kg) */
    private BigDecimal ratedWeight;

    @JsonFormat(pattern = "yyyy-MM-dd")
    /** 出厂日期 */
    private Date manufactureDate;

    /** 车辆年限 */
    private Integer serviceYears;

    /** 制造商 */
    private String manufacturer;

    /** 绑定司机ID */
    private Long driverId;

    /** 所属承运商ID */
    private Long carrierId;

    /** 所属公司ID（承运商场景下与 carrierId 一致） */
    private Long companyId;

    /** 所属公司名称 */
    private String companyName;

    /** 车辆照片 / 行驶证正页 */
    private String vehiclePhotoUrl;

    /** 道路运输证（营运证）主证 */
    private String roadPermitUrl;

    /** 道路运输证（营运证）副证 */
    private String roadPermitBackUrl;

    /** 状态（0启用 1停用） */
    private String status;
}
