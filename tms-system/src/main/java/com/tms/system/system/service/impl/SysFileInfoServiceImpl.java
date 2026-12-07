package com.tms.system.system.service.impl;

import org.apache.commons.io.FilenameUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import com.tms.common.config.TmsConfig;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.file.FileUploadUtils;
import com.tms.common.utils.file.FileUtils;
import com.tms.common.utils.file.MimeTypeUtils;
import com.tms.system.system.domain.dto.SysFileInfoSaveReq;
import com.tms.system.system.domain.vo.SysFileInfoVo;
import com.tms.system.system.mapper.SysFileInfoMapper;
import com.tms.system.system.service.ISysFileInfoService;

/**
 * 上传文件元数据 服务实现
 *
 * @author tms
 */
@Service
public class SysFileInfoServiceImpl implements ISysFileInfoService {
    private static final String REMARK_AVATAR = "user_avatar:";
    private static final String REMARK_AVATAR_FULL = "user_avatar_full:";

    @Autowired
    private SysFileInfoMapper fileInfoMapper;

    /**
     * 保存上传文件元数据
     *
     * @param file 原始上传文件
     * @param storedPath 存储路径（/profile/upload/...）
     * @param url 完整访问 URL
     * @return 已落库记录（含 fileId）
     */
    @Override
    public SysFileInfoVo saveUploadFile(MultipartFile file, String storedPath, String url) {
        return persist(file, storedPath, url, null);
    }

    /**
     * 保存用户头像到磁盘并写入 sys_file（仅存地址，不写用户表）
     *
     * @param userId 用户ID
     * @param file 头像文件
     * @param full 是否原图（false=缩略/主头像，true=原图）
     * @return 访问地址
     */
    @Override
    public String saveUserAvatar(Long userId, MultipartFile file, boolean full) throws Exception {
        if (userId == null) {
            throw new ServiceException("用户ID不能为空");
        }
        if (file == null || file.isEmpty()) {
            throw new ServiceException("上传文件不能为空");
        }
        String remark = avatarRemark(userId, full);
        String oldUrl = fileInfoMapper.selectLatestUrlByRemark(remark);
        fileInfoMapper.softDeleteByRemark(remark);

        String storedPath = FileUploadUtils.upload(TmsConfig.getAvatarPath(), file, MimeTypeUtils.IMAGE_EXTENSION, true);
        SysFileInfoVo saved = persist(file, storedPath, storedPath, remark);

        if (StringUtils.isNotEmpty(oldUrl)) {
            FileUtils.deleteFile(TmsConfig.getProfile() + FileUtils.stripPrefix(oldUrl));
        }
        return saved.getUrl();
    }

    /**
     * 查询用户头像访问地址
     *
     * @param userId 用户ID
     * @return 头像访问地址
     */
    @Override
    public String selectUserAvatarUrl(Long userId) {
        if (userId == null) {
            return null;
        }
        return fileInfoMapper.selectLatestUrlByRemark(avatarRemark(userId, false));
    }

        /**
     * 查询用户原图头像访问地址
     *
     * @param userId 用户ID
     * @return 原图头像访问地址
     */
    @Override
    public String selectUserFullAvatarUrl(Long userId) {
        if (userId == null) {
            return null;
        }
        return fileInfoMapper.selectLatestUrlByRemark(avatarRemark(userId, true));
    }

    /**
     * 按主键查询文件信息
     *
     * @param fileId 文件ID
     * @return 文件元数据
     */
    @Override
    public SysFileInfoVo selectFileById(Long fileId) {
        return fileInfoMapper.selectFileById(fileId);
    }

    /**
     * 持久化上传文件元数据
     *
     * @param file 上传文件
     * @param storedPath 存储路径
     * @param url 访问地址
     * @param remark 备注（头像等场景）
     * @return 已保存的文件信息
     */
    private SysFileInfoVo persist(MultipartFile file, String storedPath, String url, String remark) {
        SysFileInfoSaveReq info = new SysFileInfoSaveReq();
        info.setOriginalFilename(file.getOriginalFilename());
        info.setFileName(storedPath);
        info.setNewFileName(FileUtils.getName(storedPath));
        info.setUrl(url);
        info.setFileSize(file.getSize());
        info.setFileType(FilenameUtils.getExtension(file.getOriginalFilename()));
        info.setContentType(StringUtils.nvl(file.getContentType(), ""));
        info.setRemark(remark);
        try {
            info.setCreateBy(SecurityUtils.getUsername());
        } catch (Exception ignored) {
            // 匿名上传等场景可无创建人
        }
        fileInfoMapper.insertFile(info);
        SysFileInfoVo saved = new SysFileInfoVo();
        saved.setFileId(info.getFileId());
        saved.setOriginalFilename(info.getOriginalFilename());
        saved.setFileName(info.getFileName());
        saved.setNewFileName(info.getNewFileName());
        saved.setUrl(info.getUrl());
        saved.setFileSize(info.getFileSize());
        saved.setFileType(info.getFileType());
        saved.setContentType(info.getContentType());
        saved.setRemark(info.getRemark());
        return saved;
    }

    /**
     * 生成用户头像在 sys_file 中的备注键
     *
     * @param userId 用户ID
     * @param full 是否原图
     * @return 备注字符串
     */
    private static String avatarRemark(Long userId, boolean full) {
        return (full ? REMARK_AVATAR_FULL : REMARK_AVATAR) + userId;
    }
}
