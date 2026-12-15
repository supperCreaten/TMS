package com.tms.system.system.service.impl;

import com.tms.common.constant.UserConstants;
import com.tms.common.utils.StringUtils;
import com.tms.system.system.domain.dto.SysPostQuery;
import com.tms.system.system.domain.dto.SysPostSaveReq;
import com.tms.system.system.domain.vo.SysPostVo;
import com.tms.system.system.mapper.SysPostMapper;
import com.tms.system.system.service.ISysPostService;
import com.tms.system.system.service.OrgAccessService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * 岗位信息 服务实现
 *
 * @author tms
 */
@Service
public class SysPostServiceImpl implements ISysPostService {
    @Autowired
    private SysPostMapper postMapper;

    @Autowired
    private OrgAccessService orgAccessService;

    /**
     * 查询岗位信息集合
     *
     * @param query 岗位查询条件
     * @return 岗位列表
     */
    @Override
    public List<SysPostVo> selectPostList(SysPostQuery query) {
        SysPostQuery safeQuery = query == null ? new SysPostQuery() : query;
        orgAccessService.applyQuery(safeQuery);
        return postMapper.selectPostList(safeQuery);
    }

    /**
     * 通过岗位ID查询岗位信息
     *
     * @param postId 岗位ID
     * @return 岗位信息
     */
    @Override
    public SysPostVo selectPostById(Long postId) {
        SysPostVo post = postMapper.selectPostById(postId);
        if (post != null) {
            orgAccessService.assertRecord(post.getCompanyType(), post.getCompanyId());
        }
        return post;
    }

    /**
     * 校验岗位名称
     *
     * @param post 岗位信息
     * @return 结果
     */
    @Override
    public boolean checkPostNameUnique(SysPostSaveReq post) {
        long postId = StringUtils.isNull(post.getPostId()) ? -1L : post.getPostId();
        SysPostVo info = postMapper.checkPostNameUnique(post.getPostName());
        if (StringUtils.isNotNull(info) && info.getPostId() != postId) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验岗位编码
     *
     * @param post 岗位信息
     * @return 结果
     */
    @Override
    public boolean checkPostCodeUnique(SysPostSaveReq post) {
        long postId = StringUtils.isNull(post.getPostId()) ? -1L : post.getPostId();
        SysPostVo info = postMapper.checkPostCodeUnique(post.getPostCode());
        if (StringUtils.isNotNull(info) && info.getPostId() != postId) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 新增保存岗位信息
     *
     * @param post 岗位信息
     * @return 结果
     */
    @Override
    public int insertPost(SysPostSaveReq post) {
        orgAccessService.preparePost(post, false);
        if (StringUtils.isEmpty(post.getStatus())) {
            post.setStatus(UserConstants.NORMAL);
        }
        return postMapper.insertPost(post);
    }

    /**
     * 修改保存岗位信息
     *
     * @param post 岗位信息
     * @return 结果
     */
    @Override
    public int updatePost(SysPostSaveReq post) {
        orgAccessService.preparePost(post, true);
        return postMapper.updatePost(post);
    }

    /**
     * 删除岗位信息
     *
     * @param postId 岗位ID
     * @return 结果
     */
    @Override
    public int deletePostById(Long postId) {
        SysPostVo existing = postMapper.selectPostById(postId);
        if (existing != null) {
            orgAccessService.assertRecord(existing.getCompanyType(), existing.getCompanyId());
        }
        return postMapper.deletePostById(postId);
    }
}

