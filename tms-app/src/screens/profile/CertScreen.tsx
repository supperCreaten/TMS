import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useEffect, useState } from "react"
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { getMyDriverProfile, submitDriverCert } from "../../api/driver"
import { uploadFile } from "../../api/upload"
import { queryMyVehicles } from "../../api/vehicle"
import { FormField } from "../../components/FormField/FormField"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { DriverProfile, ProfileStackParamList, VehicleItem } from "../../interface"
import { isCompanyDriver, useAuthStore } from "../../store/authStore"
import { colors, radius, spacing, s, ms } from "../../theme"
import { pickImage } from "../../utils/pickImage"
import { resolvePublicUrl } from "../../utils/publicUrl"
import { showError, showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<ProfileStackParamList, "Cert">

type DocKey =
  | "idCardFrontUrl"
  | "idCardBackUrl"
  | "licenseFrontUrl"
  | "licenseBackUrl"
  | "vehiclePhotoUrl"
  | "roadPermitUrl"
  | "roadPermitBackUrl"

const DOC_FIELDS: { key: DocKey; title: string; required?: boolean }[] = [
  { key: "idCardFrontUrl", title: "身份证正面", required: true },
  { key: "idCardBackUrl", title: "身份证反面", required: true },
  { key: "licenseFrontUrl", title: "驾驶证主页", required: true },
  { key: "licenseBackUrl", title: "驾驶证副页", required: true },
  { key: "vehiclePhotoUrl", title: "行驶证正页", required: false },
  { key: "roadPermitUrl", title: "营运证主证", required: true },
  { key: "roadPermitBackUrl", title: "营运证副证", required: true },
]

function certBanner(profile: DriverProfile | null) {
  const status = profile?.certStatus || "none"
  if (status === "approved") {
    return { tone: "ok" as const, text: "资质认证已通过，可正常抢单" }
  }
  if (status === "pending") {
    return {
      tone: "warn" as const,
      text:
        Platform.OS === "web"
          ? "认证审核中，通过前暂不可抢单。可点击右上角刷新进度"
          : "认证审核中，通过前暂不可抢单。下拉可刷新进度",
    }
  }
  if (status === "rejected") {
    return {
      tone: "danger" as const,
      text: `认证已驳回：${profile?.certRejectReason || "请修改后重新提交"}`,
    }
  }
  return { tone: "muted" as const, text: "请完善证件与车辆信息并提交审核" }
}

type ProgressStep = {
  key: string
  title: string
  desc: string
  time?: string | null
  state: "done" | "current" | "todo" | "fail"
}

function buildCertProgress(profile: DriverProfile | null): ProgressStep[] {
  const status = profile?.certStatus || "none"
  if (status === "none") {
    return [
      { key: "submit", title: "提交资料", desc: "完善证件与车辆后提交", state: "todo" },
      { key: "review", title: "平台审核", desc: "提交后进入审核队列", state: "todo" },
      { key: "result", title: "审核结果", desc: "通过后可抢单", state: "todo" },
    ]
  }
  if (status === "pending") {
    return [
      {
        key: "submit",
        title: "已提交资料",
        desc: "证件与车辆信息已提交",
        time: profile?.certSubmitTime,
        state: "done",
      },
      {
        key: "review",
        title: "平台审核中",
        desc: "预计 1-2 个工作日，请耐心等待",
        state: "current",
      },
      { key: "result", title: "等待结果", desc: "通过后即可抢单", state: "todo" },
    ]
  }
  if (status === "approved") {
    return [
      {
        key: "submit",
        title: "已提交资料",
        desc: "证件与车辆信息已提交",
        time: profile?.certSubmitTime,
        state: "done",
      },
      {
        key: "review",
        title: "平台已审核",
        desc: "审核人员已完成复核",
        time: profile?.certAuditTime,
        state: "done",
      },
      {
        key: "result",
        title: "认证已通过",
        desc: "可前往货源大厅抢单",
        time: profile?.certAuditTime,
        state: "done",
      },
    ]
  }
  return [
    {
      key: "submit",
      title: "已提交资料",
      desc: "证件与车辆信息已提交",
      time: profile?.certSubmitTime,
      state: "done",
    },
    {
      key: "review",
      title: "平台已审核",
      desc: "审核未通过",
      time: profile?.certAuditTime,
      state: "done",
    },
    {
      key: "result",
      title: "认证已驳回",
      desc: profile?.certRejectReason || "请修改后重新提交",
      time: profile?.certAuditTime,
      state: "fail",
    },
  ]
}

export function CertScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const sessionUser = useAuthStore((s) => s.user)
  const company = isCompanyDriver(sessionUser?.driverType)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingKey, setUploadingKey] = useState<DocKey | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<DriverProfile | null>(null)

  const [driverName, setDriverName] = useState("")
  const [licenseType, setLicenseType] = useState("")
  const [drivingYears, setDrivingYears] = useState("")
  const [emergencyContact, setEmergencyContact] = useState("")
  const [emergencyPhone, setEmergencyPhone] = useState("")
  const [address, setAddress] = useState("")
  const [docs, setDocs] = useState<Record<DocKey, string>>({
    idCardFrontUrl: "",
    idCardBackUrl: "",
    licenseFrontUrl: "",
    licenseBackUrl: "",
    vehiclePhotoUrl: "",
    roadPermitUrl: "",
    roadPermitBackUrl: "",
  })
  const [plateNo, setPlateNo] = useState("")
  const [vehicleType, setVehicleType] = useState("")
  const [vehicleLength, setVehicleLength] = useState("")
  const [vehicleColor, setVehicleColor] = useState("")
  const [vehicleBrand, setVehicleBrand] = useState("")
  const [ratedWeight, setRatedWeight] = useState("")

  const editable =
    !company &&
    profile?.certStatus !== "pending" &&
    profile?.certStatus !== "approved"

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent === true
    const showGlobal = silent && Platform.OS === "web"
    if (silent) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)
    try {
      const data = await getMyDriverProfile({ showLoading: showGlobal })
      setProfile(data ?? null)
      setDriverName(data?.driverName || sessionUser?.name || "")
      setLicenseType(data?.licenseType || "")
      setDrivingYears(data?.drivingYears != null ? `${data.drivingYears}` : "")
      setEmergencyContact(data?.emergencyContact || "")
      setEmergencyPhone(data?.emergencyPhone || data?.phone || sessionUser?.phone || "")
      setAddress(data?.address || "")
      const nextDocs: Record<DocKey, string> = {
        idCardFrontUrl: data?.idCardFrontUrl || "",
        idCardBackUrl: data?.idCardBackUrl || "",
        licenseFrontUrl: data?.licenseFrontUrl || "",
        licenseBackUrl: data?.licenseBackUrl || "",
        vehiclePhotoUrl: "",
        roadPermitUrl: "",
        roadPermitBackUrl: "",
      }
      try {
        const vehicles = await queryMyVehicles(
          { pageNum: 1, pageSize: 1 },
          { showLoading: showGlobal },
        )
        const first: VehicleItem | undefined = vehicles?.rows?.[0]
        if (first) {
          setPlateNo(first.plateNo || "")
          setVehicleType(first.vehicleType || "")
          setVehicleLength(first.vehicleLength || "")
          setVehicleColor(first.vehicleColor || "")
          setVehicleBrand(first.vehicleBrand || "")
          setRatedWeight(first.ratedWeight != null ? `${first.ratedWeight}` : "")
          nextDocs.vehiclePhotoUrl = first.vehiclePhotoUrl || ""
          nextDocs.roadPermitUrl = first.roadPermitUrl || ""
          nextDocs.roadPermitBackUrl = first.roadPermitBackUrl || ""
        }
      } catch {
        // 车辆可选加载失败不影响证件
      }
      setDocs(nextDocs)
    } catch (err) {
      setProfile(null)
      setError(err instanceof Error ? err.message : "加载失败，请重试")
    } finally {
      if (silent) {
        setRefreshing(false)
      } else {
        setLoading(false)
      }
    }
  }, [sessionUser?.name, sessionUser?.phone])

  useEffect(() => {
    void load()
  }, [load])

  const onPickDoc = useCallback(
    async (key: DocKey) => {
      if (!editable || uploadingKey) return
      const picked = await pickImage()
      if (!picked) return
      setUploadingKey(key)
      try {
        const url = await uploadFile(picked)
        setDocs((prev) => ({ ...prev, [key]: url }))
        showSuccess("上传成功")
      } catch (err) {
        showError(err instanceof Error ? err.message : "上传失败")
      } finally {
        setUploadingKey(null)
      }
    },
    [editable, uploadingKey],
  )

  const onSubmit = useCallback(async () => {
    if (!editable) return
    if (!driverName.trim()) return showError("请填写司机姓名")
    if (!licenseType.trim()) return showError("请填写驾照类型，如 A2/B2/C1")
    if (!emergencyContact.trim()) return showError("请填写紧急联系人")
    if (!/^1\d{10}$/.test(emergencyPhone.trim())) return showError("请输入正确的联系人电话")
    for (const field of DOC_FIELDS) {
      if (field.required === false) continue
      if (!docs[field.key]) return showError(`请上传${field.title}`)
    }
    if (!plateNo.trim()) return showError("请填写车牌号码")
    if (!vehicleType.trim()) return showError("请填写车辆类型")
    if (!vehicleLength.trim()) return showError("请填写车辆长度")
    if (!vehicleColor.trim()) return showError("请填写车辆颜色")

    setSaving(true)
    try {
      await submitDriverCert({
        driverName: driverName.trim(),
        licenseType: licenseType.trim(),
        drivingYears: drivingYears ? +drivingYears : undefined,
        emergencyContact: emergencyContact.trim(),
        emergencyPhone: emergencyPhone.trim(),
        address: address.trim() || undefined,
        idCardFrontUrl: docs.idCardFrontUrl,
        idCardBackUrl: docs.idCardBackUrl,
        licenseFrontUrl: docs.licenseFrontUrl,
        licenseBackUrl: docs.licenseBackUrl,
        plateNo: plateNo.trim(),
        vehicleType: vehicleType.trim(),
        vehicleLength: vehicleLength.trim(),
        vehicleColor: vehicleColor.trim(),
        vehicleBrand: vehicleBrand.trim() || undefined,
        ratedWeight: ratedWeight ? +ratedWeight : undefined,
        vehiclePhotoUrl: docs.vehiclePhotoUrl || undefined,
        roadPermitUrl: docs.roadPermitUrl,
        roadPermitBackUrl: docs.roadPermitBackUrl,
      })
      showSuccess("已提交审核")
      await load()
    } catch (err) {
      showError(err instanceof Error ? err.message : "提交失败")
    } finally {
      setSaving(false)
    }
  }, [
    address,
    docs,
    driverName,
    drivingYears,
    editable,
    emergencyContact,
    emergencyPhone,
    licenseType,
    load,
    plateNo,
    ratedWeight,
    vehicleBrand,
    vehicleColor,
    vehicleLength,
    vehicleType,
  ])

  const banner = certBanner(profile)
  const progressSteps = buildCertProgress(profile)
  const showProgress = !company && !!profile

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.navBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={s(24)} color={colors.text} />
        </Pressable>
        <Text style={styles.navTitle}>资质认证</Text>
        {Platform.OS === "web" ? (
          <Pressable
            onPress={() => {
              if (refreshing || loading) return
              void load({ silent: true })
            }}
            hitSlop={10}
            disabled={refreshing || loading}
            style={({ pressed }) => [styles.navRight, pressed && styles.pressed]}
          >
            {refreshing ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <Ionicons name="refresh-outline" size={s(20)} color={colors.primary} />
            )}
          </Pressable>
        ) : (
          <View style={styles.navRight} />
        )}
      </View>

      {loading ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : error ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void load()}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              Platform.OS === "web" ? undefined : (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void load({ silent: true })}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                />
              )
            }
          >
            <View
              style={[
                styles.banner,
                banner.tone === "ok" && styles.bannerOk,
                banner.tone === "warn" && styles.bannerWarn,
                banner.tone === "danger" && styles.bannerDanger,
              ]}
            >
              <Text style={styles.bannerText}>{banner.text}</Text>
            </View>

            {showProgress ? (
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.sectionTitle}>审核进度</Text>
                  <Text style={styles.progressStatus}>
                    {profile?.certStatusText || profile?.certStatus || "未提交"}
                  </Text>
                </View>
                {progressSteps.map((step, index) => (
                  <ProgressStepRow
                    key={step.key}
                    step={step}
                    isLast={index === progressSteps.length - 1}
                  />
                ))}
              </View>
            ) : null}

            {company ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>公司司机档案</Text>
                <Text style={styles.hint}>证件与车辆由公司后台维护，如需变更请联系调度</Text>
                <InfoLine label="姓名" value={profile?.driverName} />
                <InfoLine label="驾照" value={profile?.licenseType} />
                <InfoLine label="认证状态" value={profile?.certStatusText || profile?.certStatus} />
                <View style={styles.docGrid}>
                  {DOC_FIELDS.map((field) => (
                    <DocTile
                      key={field.key}
                      title={field.title}
                      url={docs[field.key]}
                      disabled
                      uploading={false}
                      onPress={() => undefined}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <>
                <Text style={styles.sectionTitleOut}>基本信息</Text>
                <View style={styles.formCard}>
                  <FormField
                    label="司机姓名"
                    icon="person-outline"
                    required
                    value={driverName}
                    onChangeText={setDriverName}
                    editable={editable}
                    placeholder="请输入真实姓名"
                  />
                  <FormField
                    label="驾照类型"
                    icon="card-outline"
                    required
                    value={licenseType}
                    onChangeText={setLicenseType}
                    editable={editable}
                    placeholder="如 A2 / B2 / C1"
                  />
                  <FormField
                    label="驾龄（年）"
                    icon="time-outline"
                    value={drivingYears}
                    onChangeText={setDrivingYears}
                    editable={editable}
                    keyboardType="number-pad"
                    placeholder="选填"
                  />
                  <FormField
                    label="紧急联系人"
                    icon="people-outline"
                    required
                    value={emergencyContact}
                    onChangeText={setEmergencyContact}
                    editable={editable}
                  />
                  <FormField
                    label="联系人电话"
                    icon="call-outline"
                    required
                    value={emergencyPhone}
                    onChangeText={setEmergencyPhone}
                    editable={editable}
                    keyboardType="phone-pad"
                    maxLength={11}
                  />
                  <FormField
                    label="家庭地址"
                    icon="home-outline"
                    value={address}
                    onChangeText={setAddress}
                    editable={editable}
                    placeholder="选填"
                  />
                </View>

                <Text style={styles.sectionTitleOut}>证件信息</Text>
                <Text style={styles.hint}>含身份证、驾驶证、行驶证、营运证；行驶证选填，其余必传</Text>
                <View style={styles.docGrid}>
                  {DOC_FIELDS.map((field) => (
                    <DocTile
                      key={field.key}
                      title={field.title}
                      url={docs[field.key]}
                      disabled={!editable}
                      uploading={uploadingKey === field.key}
                      onPress={() => void onPickDoc(field.key)}
                    />
                  ))}
                </View>

                <Text style={styles.sectionTitleOut}>车辆信息</Text>
                <View style={styles.formCard}>
                  <FormField
                    label="车牌号码"
                    icon="car-outline"
                    required
                    value={plateNo}
                    onChangeText={setPlateNo}
                    editable={editable}
                    autoCapitalize="characters"
                    placeholder="如 浙A12345"
                  />
                  <FormField
                    label="车辆类型"
                    icon="bus-outline"
                    required
                    value={vehicleType}
                    onChangeText={setVehicleType}
                    editable={editable}
                    placeholder="如 高栏车 / 厢式车"
                  />
                  <FormField
                    label="车辆长度"
                    icon="resize-outline"
                    required
                    value={vehicleLength}
                    onChangeText={setVehicleLength}
                    editable={editable}
                    placeholder="如 4.2米 / 9.6米"
                  />
                  <FormField
                    label="车辆颜色"
                    icon="color-palette-outline"
                    required
                    value={vehicleColor}
                    onChangeText={setVehicleColor}
                    editable={editable}
                  />
                  <FormField
                    label="车辆品牌"
                    icon="pricetag-outline"
                    value={vehicleBrand}
                    onChangeText={setVehicleBrand}
                    editable={editable}
                    placeholder="选填"
                  />
                  <FormField
                    label="核载重量(kg)"
                    icon="barbell-outline"
                    value={ratedWeight}
                    onChangeText={setRatedWeight}
                    editable={editable}
                    keyboardType="decimal-pad"
                    placeholder="选填"
                  />
                </View>

                {editable ? (
                  <PrimaryButton
                    title={profile?.certStatus === "rejected" ? "修改后重新提交" : "提交审核"}
                    onPress={() => void onSubmit()}
                    loading={saving}
                    style={styles.submit}
                  />
                ) : null}
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  )
}

function InfoLine({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || "—"}</Text>
    </View>
  )
}

function ProgressStepRow({ step, isLast }: { step: ProgressStep; isLast: boolean }) {
  const iconName =
    step.state === "done"
      ? ("checkmark-circle" as const)
      : step.state === "fail"
        ? ("close-circle" as const)
        : step.state === "current"
          ? ("time" as const)
          : ("ellipse-outline" as const)
  const iconColor =
    step.state === "done"
      ? "#1B9E5A"
      : step.state === "fail"
        ? "#D14343"
        : step.state === "current"
          ? colors.primary
          : colors.textMuted
  return (
    <View style={styles.progressRow}>
      <View style={styles.progressRail}>
        <Ionicons name={iconName} size={s(20)} color={iconColor} />
        {!isLast ? (
          <View
            style={[
              styles.progressLine,
              (step.state === "done" || step.state === "fail") && styles.progressLineDone,
            ]}
          />
        ) : null}
      </View>
      <View style={[styles.progressBody, !isLast && styles.progressBodyGap]}>
        <Text style={styles.progressTitle}>{step.title}</Text>
        <Text style={styles.progressDesc}>{step.desc}</Text>
        {step.time ? <Text style={styles.progressTime}>{step.time}</Text> : null}
      </View>
    </View>
  )
}

function DocTile({
  title,
  url,
  disabled,
  uploading,
  onPress,
}: {
  title: string
  url?: string
  disabled?: boolean
  uploading?: boolean
  onPress: () => void
}) {
  const src = resolvePublicUrl(url)
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || uploading}
      style={({ pressed }) => [styles.docCard, pressed && !disabled && styles.pressed]}
    >
      <Text style={styles.docTitle}>{title}</Text>
      {uploading ? (
        <View style={styles.docEmpty}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : src ? (
        <Image source={{ uri: src }} style={styles.docImg} resizeMode="cover" />
      ) : (
        <View style={styles.docEmpty}>
          <Ionicons name="cloud-upload-outline" size={s(28)} color={colors.textMuted} />
          <Text style={styles.docEmptyText}>{disabled ? "未上传" : "点击上传"}</Text>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.backgroundSoft },
  flex: { flex: 1 },
  navBar: {
    height: s(48),
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: { width: s(40), height: s(40), alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: ms(17),
    fontWeight: "600",
    color: colors.text,
  },
  navRight: { width: s(40), height: s(40), alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.lg, gap: spacing.md },
  banner: {
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: colors.primaryLight,
  },
  bannerOk: { backgroundColor: "#E8F7EE" },
  bannerWarn: { backgroundColor: "#FFF7E8" },
  bannerDanger: { backgroundColor: "#FDECEC" },
  bannerText: { fontSize: ms(13), color: colors.text, lineHeight: ms(20) },
  progressCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  progressStatus: { fontSize: ms(12), color: colors.primary, fontWeight: "600" },
  progressRow: { flexDirection: "row", gap: spacing.md },
  progressRail: { width: s(20), alignItems: "center" },
  progressLine: {
    width: 2,
    flex: 1,
    minHeight: s(18),
    marginTop: 2,
    backgroundColor: colors.border,
  },
  progressLineDone: { backgroundColor: "#1B9E5A" },
  progressBody: { flex: 1, paddingBottom: spacing.sm },
  progressBodyGap: { marginBottom: spacing.sm },
  progressTitle: { fontSize: ms(14), fontWeight: "600", color: colors.text },
  progressDesc: { marginTop: 2, fontSize: ms(12), color: colors.textMuted, lineHeight: ms(18) },
  progressTime: { marginTop: 4, fontSize: ms(11), color: colors.textSecondary },
  sectionTitle: { fontSize: ms(16), fontWeight: "700", color: colors.text },
  sectionTitleOut: {
    marginTop: spacing.sm,
    fontSize: ms(16),
    fontWeight: "700",
    color: colors.text,
  },
  hint: { fontSize: ms(12), color: colors.textMuted, marginBottom: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  infoRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  infoLabel: { fontSize: ms(13), color: colors.textMuted },
  infoValue: { flex: 1, textAlign: "right", fontSize: ms(13), color: colors.text },
  docGrid: { gap: spacing.md },
  docCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  docTitle: { fontSize: ms(13), fontWeight: "600", color: colors.textSecondary },
  docImg: {
    width: "100%",
    height: s(140),
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSoft,
  },
  docEmpty: {
    height: s(110),
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSoft,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  docEmptyText: { color: colors.textMuted, fontSize: ms(12) },
  submit: { marginTop: spacing.md },
  stateWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  stateText: { color: colors.textSecondary, fontSize: ms(14), textAlign: "center" },
  retryBtn: {
    alignSelf: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: s(8),
    backgroundColor: colors.primaryLight,
  },
  retryText: { color: colors.primary, fontWeight: "600", fontSize: ms(13) },
})
