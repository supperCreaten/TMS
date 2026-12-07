package com.tms.system.system.service.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.tms.common.exception.ServiceException;
import com.tms.system.system.domain.dto.SysOperLogQuery;
import com.tms.system.system.domain.dto.SysOperLogSaveReq;
import com.tms.system.system.domain.vo.SysOperLogVo;
import com.tms.system.system.mapper.SysOperLogMapper;
import com.tms.system.system.service.ISysOperLogService;

/**
 * 操作日志 业务层处理
 */
@Service
public class SysOperLogServiceImpl implements ISysOperLogService {
    /** 按天清理时每批删除行数，与 mapper limit 一致 */
    private static final int CLEAN_BATCH = 2000;
    /** 防止条件写错时无限循环，最多删 100 万行 */
    private static final int CLEAN_MAX_ROUNDS = 500;
    /** 单次删除条数上限，避免超大 IN 查询 */
    private static final int DELETE_LIMIT = 200;

    @Autowired
    private SysOperLogMapper operLogMapper;

    /**
     * 新增操作日志
     *
     * @param operLog 操作日志
     */
    @Override
    public void insertOperlog(SysOperLogSaveReq operLog) {
        operLogMapper.insertOperlog(operLog);
    }

    /**
     * 查询操作日志列表
     *
     * @param query 查询条件
     * @return 操作日志列表
     */
    @Override
    public List<SysOperLogVo> selectOperLogList(SysOperLogQuery query) {
        return operLogMapper.selectOperLogList(query == null ? new SysOperLogQuery() : query);
    }

    /**
     * 按主键查询操作日志
     *
     * @param operId 日志ID
     * @return 操作日志
     */
    @Override
    public SysOperLogVo selectOperLogById(Long operId) {
        return operLogMapper.selectOperLogById(operId);
    }

    /**
     * 批量删除操作日志
     *
     * @param operIds 日志ID数组
     * @return 影响行数
     */
    @Override
    public int deleteOperLogByIds(Long[] operIds) {
        if (operIds == null || operIds.length == 0) {
            return 0;
        }
        if (operIds.length > DELETE_LIMIT) {
            throw new ServiceException("一次最多删除 " + DELETE_LIMIT + " 条操作日志");
        }
        return operLogMapper.deleteOperLogByIds(operIds);
    }

    /**
     * 清空操作日志
     */
    @Override
    public void cleanOperLog() {
        operLogMapper.cleanOperLog();
    }

    /**
     * 清理指定天数之前的操作日志
     *
     * @param days 保留天数
     */
    @Override
    public void cleanOperLogByDays(int days) {
        if (days <= 0) {
            return;
        }
        for (int round = 0; round < CLEAN_MAX_ROUNDS; round++) {
            int deleted = operLogMapper.cleanOperLogByDays(days);
            if (deleted < CLEAN_BATCH) {
                return;
            }
        }
    }
}
