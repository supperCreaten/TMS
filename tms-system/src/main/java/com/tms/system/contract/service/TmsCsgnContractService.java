package com.tms.system.contract.service;

import java.util.List;
import com.tms.system.contract.domain.dto.TmsCsgnContractQueryDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;

/**
 * 托运合同 服务层
 */
public interface TmsCsgnContractService {
    /**
     * 根据条件查询托运合同列表
     *
     * @param query 托运合同查询条件
     * @return 托运合同列表
     */
    List<TmsCsgnContractVO> selectCsgnContractList(TmsCsgnContractQueryDTO query);

    /**
     * 按主键查询托运合同
     *
     * @param id 合同ID
     * @return 托运合同信息
     */
    TmsCsgnContractVO selectCsgnContractById(Long id);

    /**
     * 新增托运合同
     *
     * @param contract 托运合同保存参数
     * @return 结果
     */
    int insertCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 修改托运合同
     *
     * @param contract 托运合同保存参数
     * @return 结果
     */
    int updateCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 批量删除托运合同
     *
     * @param ids 合同ID数组
     * @return 结果
     */
    int deleteCsgnContractByIds(Long[] ids);
}