package com.tms.system.contract.service.impl;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.tms.common.utils.StringUtils;
import com.tms.system.contract.domain.dto.TmsCsgnContractQueryDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import com.tms.system.contract.mapper.TmsCsgnContractMapper;
import com.tms.system.contract.service.TmsCsgnContractService;
import com.tms.system.system.service.OrgAccessService;

/**
 * 托运合同 服务层实现
 */
@Service
public class TmsCsgnContractServiceImpl implements TmsCsgnContractService {
    /** 合同编号前缀 */
    private static final String CONTRACT_NO_PREFIX = "YS";

    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    @Autowired
    private TmsCsgnContractMapper csgnContractMapper;

    @Autowired
    private OrgAccessService orgAccessService;

        /**
     * 根据条件查询托运合同列表
     *
     * @param query 托运合同查询条件
     * @return 托运合同列表
     */
    @Override
    public List<TmsCsgnContractVO> selectCsgnContractList(TmsCsgnContractQueryDTO query) {
        TmsCsgnContractQueryDTO safeQuery = query == null ? new TmsCsgnContractQueryDTO() : query;
        orgAccessService.applyCustomerCarrierScope(safeQuery);
        return csgnContractMapper.selectCsgnContractList(safeQuery);
    }

        /**
     * 按主键查询托运合同
     *
     * @param id 合同ID
     * @return 托运合同信息
     */
    @Override
    public TmsCsgnContractVO selectCsgnContractById(Long id) {
        return csgnContractMapper.selectCsgnContractById(id);
    }

        /**
     * 新增托运合同
     *
     * @param contract 托运合同保存参数
     * @return 结果
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public int insertCsgnContract(TmsCsgnContractSaveDTO contract) {
        contract.setContractNo(generateContractNo());
        contract.setContractName(generateContractName(contract));
        contract.setContractStatus("0");
        return csgnContractMapper.insertCsgnContract(contract);
    }

        /**
     * 修改托运合同
     *
     * @param contract 托运合同保存参数
     * @return 结果
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateCsgnContract(TmsCsgnContractSaveDTO contract) {
        return csgnContractMapper.updateCsgnContract(contract);
    }

        /**
     * 批量删除托运合同
     *
     * @param ids 合同ID数组
     * @return 结果
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteCsgnContractByIds(Long[] ids) {
        return csgnContractMapper.deleteCsgnContractByIds(ids);
    }

    /**
     * 生成合同编号：YS + yyyyMMdd + 4位自增（如 YS202612020001）
     */
    private String generateContractNo() {
        String prefix = CONTRACT_NO_PREFIX + LocalDate.now().format(DAY_FMT);
        String maxNo = csgnContractMapper.selectMaxContractNoByPrefix(prefix);
        int seq = 1;
        if (StringUtils.isNotEmpty(maxNo) && maxNo.length() >= prefix.length() + 4) {
            try {
                seq = Integer.parseInt(maxNo.substring(prefix.length())) + 1;
            } catch (NumberFormatException ignored) {
                seq = 1;
            }
        }
        return prefix + String.format("%04d", seq);
    }

    /**
     * 生成合同名称：partyA + "-" + partyB + "托运合同"
     */
    private String generateContractName(TmsCsgnContractSaveDTO contract) {
        String partyA = StringUtils.trim(contract.getPartyA());
        String partyB = StringUtils.trim(contract.getPartyB());
        String name = partyA + "-" + partyB + "托运合同";
        if (name.length() > 100) {
            name = name.substring(0, 100);
        }
        return name;
    }
}
