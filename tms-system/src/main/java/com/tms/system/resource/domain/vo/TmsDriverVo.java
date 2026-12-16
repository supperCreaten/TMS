package com.tms.system.resource.domain.vo;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.annotation.Excel;
import com.tms.common.annotation.Excel.Type;
import com.tms.system.resource.domain.enums.DriverCertStatusEnum;
import com.tms.system.resource.domain.enums.DriverStatusEnum;
import lombok.Data;

/**
 * 司机列表 / 详情 / 导入导出返回
 */
@Data
public class TmsDriverVo {
    /** 司机ID */
    private Long driverId;

    /** 绑定系统用户ID */
    private Long userId;

    /** 司机类型（social社会 / company公司自有） */
    private String driverType;

    @Excel(name = "司机编号", sort = 1, type = Type.EXPORT)
    /** 司机编号 */
    private String driverNo;

    @Excel(name = "司机姓名", sort = 2, required = true)
    /** 司机姓名 */
    private String driverName;

    @Excel(name = "身份证号", sort = 3, required = true)
    /** 身份证号 */
    private String idCardNo;

    @Excel(name = "性别", readConverterExp = "0=男,1=女", sort = 4, required = true)
    /** 性别（0男 1女） */
    private String gender;

    @Excel(name = "年龄", sort = 5)
    /** 年龄 */
    private Integer age;

    @Excel(name = "手机号码", sort = 6, required = true, pattern = "^1\\d{10}$", patternMessage = "请输入正确的手机号")
    /** 手机号码 */
    private String phone;

    @Excel(name = "驾照类型", sort = 7, required = true)
    /** 驾照类型 */
    private String licenseType;

    @Excel(name = "驾龄", sort = 8)
    /** 驾龄（年） */
    private Integer drivingYears;

    @Excel(name = "紧急联系人", sort = 9, required = true)
    /** 紧急联系人 */
    private String emergencyContact;

    @Excel(name = "联系人电话", sort = 10, required = true, pattern = "^1\\d{10}$", patternMessage = "请输入正确的手机号")
    /** 联系人电话 */
    private String emergencyPhone;

    /** 所属承运商ID */
    private Long carrierId;

    /** 所属承运商名称 */
    private String carrierName;

    /** 所属公司ID */
    private Long companyId;

    @Excel(name = "公司名称", sort = 11)
    /** 所属公司名称 */
    private String companyName;

    @Excel(name = "家庭地址", sort = 12)
    /** 家庭地址 */
    private String address;

    /** 身份证正面 */
    private String idCardFrontUrl;
    /** 身份证反面 */
    private String idCardBackUrl;
    /** 驾驶证主页 */
    private String licenseFrontUrl;
    /** 驾驶证副页 */
    private String licenseBackUrl;

    /** 资质认证状态 none/pending/approved/rejected */
    private String certStatus;

    /** 认证状态中文 */
    private String certStatusText;

    public void setCertStatus(String certStatus) {
        this.certStatus = certStatus;
        this.certStatusText = DriverCertStatusEnum.getDescByCode(certStatus);
    }

    public String getCertStatusText() {
        if (certStatusText != null && !certStatusText.isEmpty()) {
            return certStatusText;
        }
        return DriverCertStatusEnum.getDescByCode(certStatus);
    }

    /** 认证驳回原因 */
    private String certRejectReason;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    /** 认证提交时间 */
    private Date certSubmitTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    /** 认证审核时间 */
    private Date certAuditTime;

    /** 认证审核人 */
    private String certAuditBy;

    @Excel(name = "状态", readConverterExp = "0=空闲,1=请假,2=休息,3=出车,4=停用", sort = 13)
    /** 状态（0空闲 1请假 2休息 3出车 4停用） */
    private String status;

    /** 状态中文 */
    private String statusText;

    @Excel(name = "备注", sort = 14)
    /** 备注 */
    private String remark;

    /** 创建者 */
    private String createBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "创建时间", width = 20, dateFormat = "yyyy-MM-dd HH:mm:ss", sort = 15, type = Type.EXPORT)
    /** 创建时间 */
    private Date createTime;

    public String getStatusText() {
        return DriverStatusEnum.getDescByCode(this.getStatus());
    }

}
