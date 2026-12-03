package com.tms.system.system.service;

import java.util.Date;
import java.util.List;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.domain.dto.SysUserAuthRoleReq;
import com.tms.system.system.domain.dto.SysUserQuery;
import com.tms.system.system.domain.dto.SysUserResetPwdReq;
import com.tms.system.system.domain.dto.SysUserSaveReq;
import com.tms.system.system.domain.dto.SysUserStatusReq;
import com.tms.system.system.domain.vo.SysUserPageVo;

/**
 * 用户 业务层
 * 
 * @author tms
 */
public interface ISysUserService
{
    /**
     * 根据条件分页查询用户列表
     * 
     * @param query 用户查询条件
     * @return 用户分页列表
     */
    public List<SysUserPageVo> selectUserList(SysUserQuery query);

    /**
     * 根据条件分页查询已分配用户角色列表
     * 
     * @param query 用户查询条件
     * @return 用户分页列表
     */
    public List<SysUserPageVo> selectAllocatedList(SysUserQuery query);

    /**
     * 根据条件分页查询未分配用户角色列表
     * 
     * @param query 用户查询条件
     * @return 用户分页列表
     */
    public List<SysUserPageVo> selectUnallocatedList(SysUserQuery query);

    /**
     * 通过用户名查询用户
     * 
     * @param userName 用户名
     * @return 用户对象信息
     */
    public SysUserVo selectUserByUserName(String userName);

    /**
     * 通过用户ID查询用户
     * 
     * @param userId 用户ID
     * @return 用户对象信息
     */
    public SysUserVo selectUserById(Long userId);

    /**
     * 用户详情（管理端出参）
     *
     * @param userId 用户ID
     * @return 用户详情
     */
    public SysUserVo selectUserVoById(Long userId);

    /**
     * 根据用户ID查询用户所属角色组
     * 
     * @param userName 用户名
     * @return 结果
     */
    public String selectUserRoleGroup(String userName);

    /**
     * 校验用户名称是否唯一
     * 
     * @param user 用户信息
     * @return 结果
     */
    public boolean checkUserNameUnique(SysUserVo user);

    /**
     * 校验用户名称是否唯一
     *
     * @param user 用户保存参数
     * @return 结果
     */
    public boolean checkUserNameUnique(SysUserSaveReq user);

    /**
     * 校验手机号码是否唯一
     *
     * @param user 用户信息
     * @return 结果
     */
    public boolean checkPhoneUnique(SysUserVo user);

    /**
     * 校验手机号码是否唯一
     *
     * @param user 用户保存参数
     * @return 结果
     */
    public boolean checkPhoneUnique(SysUserSaveReq user);

    /**
     * 校验email是否唯一
     *
     * @param user 用户信息
     * @return 结果
     */
    public boolean checkEmailUnique(SysUserVo user);

    /**
     * 校验email是否唯一
     *
     * @param user 用户保存参数
     * @return 结果
     */
    public boolean checkEmailUnique(SysUserSaveReq user);

    /**
     * 校验用户是否允许操作
     * 
     * @param user 用户信息
     */
    public void checkUserAllowed(SysUserVo user);

    /**
     * 校验用户是否允许操作
     *
     * @param userId 用户ID
     */
    public void checkUserAllowed(Long userId);

    /**
     * 新增用户信息
     * 
     * @param user 用户信息
     * @return 结果
     */
    public int insertUser(SysUserVo user);

    /**
     * 新增用户信息
     *
     * @param user 用户保存参数
     * @return 结果
     */
    public int insertUser(SysUserSaveReq user);

    /**
     * 注册用户信息
     * 
     * @param user 用户信息
     * @return 结果
     */
    public boolean registerUser(SysUserVo user);

    /**
     * 修改用户信息
     * 
     * @param user 用户信息
     * @return 结果
     */
    public int updateUser(SysUserVo user);

    /**
     * 修改用户信息
     *
     * @param user 用户保存参数
     * @return 结果
     */
    public int updateUser(SysUserSaveReq user);

    /**
     * 用户授权角色
     * 
     * @param userId 用户ID
     * @param roleIds 角色组
     */
    public void insertUserAuth(Long userId, Long[] roleIds);

    /**
     * 用户授权角色
     *
     * @param req 授权参数
     */
    public void insertUserAuth(SysUserAuthRoleReq req);

    /**
     * 修改用户状态
     * 
     * @param user 用户信息
     * @return 结果
     */
    public int updateUserStatus(SysUserVo user);

    /**
     * 修改用户状态
     *
     * @param req 状态参数
     * @return 结果
     */
    public int updateUserStatus(SysUserStatusReq req);

    /**
     * 修改用户基本信息
     * 
     * @param user 用户信息
     * @return 结果
     */
    public int updateUserProfile(SysUserVo user);

    /**
     * 修改用户头像（落盘并写入 sys_file 地址，不写用户表）
     *
     * @param userId 用户ID
     * @param avatarFile 头像文件
     * @param fullFile 原图文件（可空）
     * @return 主头像访问地址
     */
    public String updateUserAvatar(Long userId, org.springframework.web.multipart.MultipartFile avatarFile,
            org.springframework.web.multipart.MultipartFile fullFile) throws Exception;

    /**
     * 更新用户登录信息（IP和登录时间）
     * 
     * @param userId 用户ID
     * @param loginIp 登录IP地址
     * @param loginDate 登录时间
     * @return 结果
     */
    public void updateLoginInfo(Long userId, String loginIp, Date loginDate);

    /**
     * 重置用户密码
     * 
     * @param user 用户信息
     * @return 结果
     */
    public int resetPwd(SysUserVo user);

    /**
     * 重置用户密码
     *
     * @param req 重置密码参数
     * @return 结果
     */
    public int resetPwd(SysUserResetPwdReq req);

    /**
     * 重置用户密码
     * 
     * @param userId 用户ID
     * @param password 密码
     * @return 结果
     */
    public int resetUserPwd(Long userId, String password);

    /**
     * 通过用户ID删除用户
     * 
     * @param userId 用户ID
     * @return 结果
     */
    public int deleteUserById(Long userId);

    /**
     * 批量删除用户信息
     * 
     * @param userIds 需要删除的用户ID
     * @return 结果
     */
    public int deleteUserByIds(Long[] userIds);

    /**
     * 导入用户数据
     * 
     * @param userList 用户数据列表
     * @param isUpdateSupport 是否更新支持，如果已存在，则进行更新数据
     * @param operName 操作用户
     * @return 结果
     */
    public String importUser(List<SysUserVo> userList, Boolean isUpdateSupport, String operName);
}
