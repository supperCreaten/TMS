package com.tms.system.resource.domain.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.annotation.Excel;
import com.tms.common.annotation.Excel.Type;
import com.tms.system.resource.domain.enums.VehicleStatusEnum;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;

/**
 * 车辆列表 / 详情 / 导入导出返回
 */
@Data
public class TmsVehicleVo {
    /**
     * 车辆ID
     */
    private Long vehicleId;

    @Excel(name = "车辆编号", sort = 1, type = Type.EXPORT)
    /** 车辆编号 */
    private String vehicleNo;

    @Excel(name = "车牌号码", sort = 2, required = true)
    /** 车牌号码 */
    private String plateNo;

    @Excel(name = "车辆类型", sort = 3, required = true)
    /** 车辆类型 */
    private String vehicleType;

    @Excel(name = "车辆长度", sort = 4, required = true)
    /** 车辆长度 */
    private String vehicleLength;

    @Excel(name = "核定载客", sort = 5, required = true)
    /** 核定载客 */
    private Integer ratedPassengers;

    @Excel(name = "车辆颜色", sort = 6, required = true)
    /** 车辆颜色 */
    private String vehicleColor;

    @Excel(name = "车辆品牌", sort = 7)
    /** 车辆品牌 */
    private String vehicleBrand;

    @Excel(name = "核载体积(m³)", sort = 8)
    /** 核载体积(m³) */
    private BigDecimal ratedVolume;

    @Excel(name = "核载重量(kg)", sort = 9)
    /** 核载重量(kg) */
    private BigDecimal ratedWeight;

    @JsonFormat(pattern = "yyyy-MM-dd")
    @Excel(name = "出厂日期", width = 14, dateFormat = "yyyy-MM-dd", sort = 10)
    /** 出厂日期 */
    private Date manufactureDate;

    @Excel(name = "车辆年限", sort = 11)
    /** 车辆年限 */
    private Integer serviceYears;

    @Excel(name = "制造商", sort = 12)
    /** 制造商 */
    private String manufacturer;

    /**
     * 绑定司机ID
     */
    private Long driverId;

    @Excel(name = "司机姓名", sort = 13)
    /** 绑定司机姓名 */
    private String driverName;

    /** 绑定司机电话 */
    private String driverPhone;

    /** 绑定司机状态（0启用 1停用） */
    private String driverStatus;

    /**
     * 所属承运商ID
     */
    private Long carrierId;

    /**
     * 所属承运商名称
     */
    private String carrierName;

    /**
     * 所属公司ID
     */
    private Long companyId;

    @Excel(name = "公司名称", sort = 14)
    /** 所属公司名称 */
    private String companyName;

    /**
     * 车辆照片 / 行驶证正页
     */
    private String vehiclePhotoUrl;

    /**
     * 道路运输证（营运证）主证
     */
    private String roadPermitUrl;

    /**
     * 道路运输证（营运证）副证
     */
    private String roadPermitBackUrl;

    @Excel(name = "状态", readConverterExp = "0=启用,1=停用", sort = 16)
    /** 状态 */
    private String status;

    /**
     * 状态
     */
    private String statusText;

    @Excel(name = "备注", sort = 17)
    /** 备注 */
    private String remark;

    /**
     * 创建者
     */
    private String createBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "创建时间", width = 20, dateFormat = "yyyy-MM-dd HH:mm:ss", sort = 18, type = Type.EXPORT)
    /** 创建时间 */
    private Date createTime;

    public String getStatusText() {
        return VehicleStatusEnum.getDescByCode(this.getStatus());
    }
}
