package com.tms.system.system.service.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.tms.system.system.domain.dto.SysLogininforQuery;
import com.tms.system.system.domain.dto.SysLogininforSaveReq;
import com.tms.system.system.domain.vo.SysLogininforVo;
import com.tms.system.system.mapper.SysLogininforMapper;
import com.tms.system.system.service.ISysLogininforService;

/**
 * 系统访问日志情况信息 服务层处理
 *
 * @author tms
 */
@Service
public class SysLogininforServiceImpl implements ISysLogininforService {

    @Autowired
    private SysLogininforMapper logininforMapper;

    /**
     * 新增系统登录日志
     *
     * @param logininfor 访问日志
     */
    @Override
    public void insertLogininfor(SysLogininforSaveReq logininfor) {
        logininforMapper.insertLogininfor(logininfor);
    }

    /**
     * 查询系统登录日志集合
     *
     * @param query 查询条件
     * @return 登录记录集合
     */
    @Override
    public List<SysLogininforVo> selectLogininforList(SysLogininforQuery query) {
        return logininforMapper.selectLogininforList(query == null ? new SysLogininforQuery() : query);
    }

    /**
     * 查询登录日志详情
     *
     * @param infoId 登录日志ID
     * @return 登录日志详情
     */
    @Override
    public SysLogininforVo selectLogininforById(Long infoId) {
        return logininforMapper.selectLogininforById(infoId);
    }

    /**
     * 批量删除系统登录日志
     *
     * @param infoIds 需要删除的登录日志ID
     * @return 结果
     */
    @Override
    public int deleteLogininforByIds(Long[] infoIds) {
        return logininforMapper.deleteLogininforByIds(infoIds);
    }

    /**
     * 清空系统登录日志
     */
    @Override
    public void cleanLogininfor() {
        logininforMapper.cleanLogininfor();
    }

    /**
     * 按天数清理登录日志
     *
     * @param days 保留天数
     */
    @Override
    public void cleanLogininforByDays(int days) {
        logininforMapper.cleanLogininforByDays(days);
    }
}
