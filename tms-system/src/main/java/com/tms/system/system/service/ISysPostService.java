package com.tms.system.system.service;

import com.tms.system.system.domain.dto.SysPostQuery;
import com.tms.system.system.domain.dto.SysPostSaveReq;
import com.tms.system.system.domain.vo.SysPostVo;

import java.util.List;

/**
 * 岗位信息 服务层
 *
 * @author tms
 */
public interface ISysPostService {
    /**
     * 查询岗位信息集合
     *
     * @param query 岗位查询条件
     * @return 岗位列表
     */
    List<SysPostVo> selectPostList(SysPostQuery query);

    /**
     * 通过岗位ID查询岗位信息
     *
     * @param postId 岗位ID
     * @return 岗位信息
     */
    SysPostVo selectPostById(Long postId);

    /**
     * 校验岗位名称
     *
     * @param post 岗位信息
     * @return 结果
     */
    boolean checkPostNameUnique(SysPostSaveReq post);

    /**
     * 校验岗位编码
     *
     * @param post 岗位信息
     * @return 结果
     */
    boolean checkPostCodeUnique(SysPostSaveReq post);

    /**
     * 新增保存岗位信息
     *
     * @param post 岗位信息
     * @return 结果
     */
    int insertPost(SysPostSaveReq post);

    /**
     * 修改保存岗位信息
     *
     * @param post 岗位信息
     * @return 结果
     */
    int updatePost(SysPostSaveReq post);

    /**
     * 删除岗位信息
     *
     * @param postId 岗位ID
     * @return 结果
     */
    int deletePostById(Long postId);
}
