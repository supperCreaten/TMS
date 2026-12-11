package com.tms.system.resource.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.resource.domain.dto.TmsDriverSaveReq;
import com.tms.system.resource.domain.vo.TmsDriverVo;

/**
 * 司机 数据层
 */
public interface TmsDriverMapper {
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
    TmsDriverVo selectDriverByUserId(@Param("userId") Long userId);

    /**
     * 校验手机号是否唯一
     *
     * @param phone 手机号
     * @return 已存在的司机，无则 null
     */
    TmsDriverVo checkPhoneUnique(@Param("phone") String phone);

    /**
     * 按手机号查询司机完整信息
     *
     * @param phone 手机号
     * @return 司机信息，无则 null
     */
    TmsDriverVo selectDriverByPhone(@Param("phone") String phone);

    /**
     * 按手机号 + 物流公司名称匹配公司自有司机
     *
     * @param phone 手机号
     * @param companyName 物流公司名称（匹配 company_name 或承运商名称）
     * @return 司机信息，无则 null
     */
    TmsDriverVo selectCompanyDriverByPhoneAndCompany(
            @Param("phone") String phone,
            @Param("companyName") String companyName);

    /**
     * 校验身份证号是否唯一
     *
     * @param idCardNo 身份证号
     * @return 已存在的司机，无则 null
     */
    TmsDriverVo checkIdCardUnique(@Param("idCardNo") String idCardNo);

    /**
     * 批量查询已存在手机号
     */
    List<String> selectExistingPhones(@Param("phones") List<String> phones);

    /**
     * 批量查询已存在身份证号
     */
    List<String> selectExistingIdCards(@Param("idCards") List<String> idCards);

    /**
     * 按前缀查询最大司机编号
     *
     * @param prefix 编号前缀
     * @return 最大编号，无则 null
     */
    String selectMaxDriverNoByPrefix(@Param("prefix") String prefix);

    /**
     * 新增司机
     *
     * @param driver 司机参数
     * @return 影响行数
     */
    int insertDriver(TmsDriverSaveReq driver);

    /**
     * 批量新增司机
     */
    int batchInsertDriver(@Param("list") List<TmsDriverSaveReq> list);

    /**
     * 修改司机
     *
     * @param driver 司机参数
     * @return 影响行数
     */
    int updateDriver(TmsDriverSaveReq driver);

    /**
     * 批量逻辑删除司机
     *
     * @param driverIds 司机ID数组
     * @return 影响行数
     */
    int deleteDriverByIds(@Param("driverIds") Long[] driverIds);
}
