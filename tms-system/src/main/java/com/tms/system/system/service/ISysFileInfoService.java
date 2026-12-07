package com.tms.system.system.service;

import org.springframework.web.multipart.MultipartFile;
import com.tms.system.system.domain.vo.SysFileInfoVo;

/**
 * 上传文件元数据 服务层
 *
 * @author tms
 */
public interface ISysFileInfoService {
    /**
     * 保存上传文件元数据
     *
     * @param file 原始上传文件
     * @param storedPath 存储路径（/profile/upload/...）
     * @param url 完整访问 URL
     * @return 已落库记录（含 fileId）
     */
    SysFileInfoVo saveUploadFile(MultipartFile file, String storedPath, String url);

    /**
     * 保存用户头像到磁盘并写入 sys_file（仅存地址，不写用户表）
     *
     * @param userId 用户ID
     * @param file 头像文件
     * @param full 是否原图（false=缩略/主头像，true=原图）
     * @return 访问地址
     */
    String saveUserAvatar(Long userId, MultipartFile file, boolean full) throws Exception;

    /**
     * 查询用户头像访问地址
     *
     * @param userId 用户ID
     * @return 头像访问地址
     */
    String selectUserAvatarUrl(Long userId);

    /**
     * 查询用户原图头像访问地址
     *
     * @param userId 用户ID
     * @return 原图头像访问地址
     */
    String selectUserFullAvatarUrl(Long userId);

    /**
     * 按主键查询文件信息
     *
     * @param fileId 文件ID
     * @return 文件元数据
     */
    SysFileInfoVo selectFileById(Long fileId);
}
