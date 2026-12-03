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
     * 查询托运合同列表
     */
    List<TmsCsgnContractVO> selectCsgnContractList(TmsCsgnContractQueryDTO query);

    /**
     * 按主键查询托运合同
     */
    TmsCsgnContractVO selectCsgnContractById(Long id);


    /**
     * 新增托运合同
     */
    int insertCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 修改托运合同
     */
    int updateCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 批量删除托运合同
     */
    int deleteCsgnContractByIds(Long[] ids);
}
