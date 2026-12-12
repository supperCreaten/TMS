package com.tms.system.resource.domain.dto;

import java.math.BigDecimal;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 社会司机提交资质认证（证件 + 车辆）
 */
@Data
public class TmsDriverCertSubmitReq {
    @NotBlank(message = "司机姓名不能为空")
    private String driverName;

    @NotBlank(message = "驾照类型不能为空")
    private String licenseType;

    /** 驾龄（年） */
    private Integer drivingYears;

    @NotBlank(message = "紧急联系人不能为空")
    private String emergencyContact;

    @NotBlank(message = "联系人电话不能为空")
    private String emergencyPhone;

    /** 家庭地址 */
    private String address;

    @NotBlank(message = "请上传身份证正面")
    private String idCardFrontUrl;

    @NotBlank(message = "请上传身份证反面")
    private String idCardBackUrl;

    @NotBlank(message = "请上传驾驶证主页")
    private String licenseFrontUrl;

    @NotBlank(message = "请上传驾驶证副页")
    private String licenseBackUrl;

    @NotBlank(message = "车牌号码不能为空")
    private String plateNo;

    @NotBlank(message = "车辆类型不能为空")
    private String vehicleType;

    @NotBlank(message = "车辆长度不能为空")
    private String vehicleLength;

    @NotBlank(message = "车辆颜色不能为空")
    private String vehicleColor;

    /** 车辆品牌 */
    private String vehicleBrand;

    /** 核载重量(kg) */
    private BigDecimal ratedWeight;

    /** 核载体积(m³) */
    private BigDecimal ratedVolume;

    @JsonFormat(pattern = "yyyy-MM-dd")
    /** 出厂日期 */
    private Date manufactureDate;

    /** 车辆年限 */
    private Integer serviceYears;

    /** 车辆照片 / 行驶证正页 */
    private String vehiclePhotoUrl;

    @NotBlank(message = "请上传营运证主证")
    /** 道路运输证（营运证）主证 */
    private String roadPermitUrl;

    @NotBlank(message = "请上传营运证副证")
    /** 道路运输证（营运证）副证 */
    private String roadPermitBackUrl;
}
