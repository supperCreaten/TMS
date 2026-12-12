package com.tms.system.resource.service;

import java.util.List;
import org.springframework.web.multipart.MultipartFile;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.system.resource.domain.dto.TmsDriverCertAuditReq;
import com.tms.system.resource.domain.dto.TmsDriverCertSubmitReq;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.resource.domain.dto.TmsDriverSaveReq;
import com.tms.system.resource.domain.vo.TmsDriverVo;

/**
 * 司机 业务层
 */
public interface ITmsDriverService {
    /**
     * 查询司机列表
     *
     * @param query 查询条件
     * @return 司机列表
     */
    List<TmsDriverVo> selectDriverList(TmsDriverQuery query);

    /**
     * 按主键查询司机
     *
     * @param driverId 司机ID
     * @return 司机信息
     */
    TmsDriverVo selectDriverById(Long driverId);

    /**
     * 按绑定的系统用户查询司机
     *
     * @param userId 系统用户ID
     * @return 司机信息，无则 null
     */
    TmsDriverVo selectDriverByUserId(Long userId);

    /**
     * 解析当前登录用户对应的司机档案。
     * 社会司机 / 公司司机均优先按 user_id 绑定查找，找不到再按登录手机号兜底。
     *
     * @return 司机信息，无则 null
     */
    TmsDriverVo resolveCurrentDriver();

    /**
     * 校验手机号唯一
     *
     * @param req 司机参数
     * @return true=唯一
     */
    boolean checkPhoneUnique(TmsDriverSaveReq req);

    /**
     * 校验身份证号唯一
     *
     * @param req 司机参数
     * @return true=唯一
     */
    boolean checkIdCardUnique(TmsDriverSaveReq req);

    /**
     * 新增司机
     *
     * @param req 司机参数
     * @return 影响行数
     */
    int insertDriver(TmsDriverSaveReq req);

    /**
     * 修改司机
     *
     * @param req 司机参数
     * @return 影响行数
     */
    int updateDriver(TmsDriverSaveReq req);

    /**
     * 批量删除司机
     *
     * @param driverIds 司机ID数组
     * @return 影响行数
     */
    int deleteDriverByIds(Long[] driverIds);

    /**
     * 导入司机
     *
     * @param file 导入文件
     * @param partialCommit true=部分校验通过入库；false=全部通过才入库
     * @param operName 操作人
     * @return 导入结果
     */
    ExcelImportCommitResult importDriver(MultipartFile file, boolean partialCommit, String operName);

    /**
     * 社会司机提交资质认证（证件 + 车辆）
     *
     * @param req 认证资料
     */
    void submitCert(TmsDriverCertSubmitReq req);

    /**
     * 审核通过资质认证
     *
     * @param driverId 司机ID
     */
    void approveCert(Long driverId);

    /**
     * 驳回资质认证
     *
     * @param req 含司机ID与驳回原因
     */
    void rejectCert(TmsDriverCertAuditReq req);
}
