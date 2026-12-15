import { Ionicons } from "@expo/vector-icons"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { useCallback, useState } from "react"
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { PrimaryButton } from "../../components/PrimaryButton/PrimaryButton"
import { ProfileStackParamList } from "../../interface"
import { colors, radius, spacing, s, ms } from "../../theme"
import { showError, showSuccess } from "../../utils/toast"

type Props = NativeStackScreenProps<ProfileStackParamList, "Help">

const FAQ = [
  {
    q: "如何抢单？",
    a: "在首页货源大厅浏览货源，点击详情后确认信息并抢单。社会司机需先完成资质认证。",
  },
  {
    q: "运单状态有哪些？",
    a: "常见状态包括待发车、运输中、已签收。可在「运单」页查看并操作发车。",
  },
  {
    q: "忘记密码怎么办？",
    a: "在登录页点击「忘记密码」，按手机号重置登录密码后重新登录。",
  },
  {
    q: "认证一直未通过？",
    a: "请检查身份证、驾驶证照片是否清晰完整。被驳回后可在「资质认证」中按原因修改后重新提交。",
  },
] as const

const SERVICE_PHONE = "400-800-1234"

export function HelpScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [expanded, setExpanded] = useState<number | null>(0)
  const [content, setContent] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const onCall = useCallback(() => {
    void Linking.openURL(`tel:${SERVICE_PHONE.replace(/-/g, "")}`)
  }, [])

  const onSubmit = useCallback(async () => {
    const text = content.trim()
    if (text.length < 5) {
      showError("请至少填写 5 个字的反馈内容")
      return
    }
    setSubmitting(true)
    try {
      // 暂无独立反馈接口：本地提交成功提示，后续可对接客服工单
      await new Promise((resolve) => setTimeout(resolve, 400))
      setContent("")
      showSuccess("反馈已提交，我们会尽快处理")
    } finally {
      setSubmitting(false)
    }
  }, [content])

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
        <Text style={styles.navTitle}>帮助与反馈</Text>
        <View style={styles.navRight} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>常见问题</Text>
        <View style={styles.card}>
          {FAQ.map((item, index) => {
            const open = expanded === index
            return (
              <View key={item.q} style={index < FAQ.length - 1 ? styles.faqBorder : null}>
                <Pressable
                  onPress={() => setExpanded(open ? null : index)}
                  style={({ pressed }) => [styles.faqHead, pressed && styles.pressedBg]}
                >
                  <Text style={styles.faqQ}>{item.q}</Text>
                  <Ionicons
                    name={open ? "chevron-up" : "chevron-down"}
                    size={s(18)}
                    color={colors.textMuted}
                  />
                </Pressable>
                {open ? <Text style={styles.faqA}>{item.a}</Text> : null}
              </View>
            )
          })}
        </View>

        <Text style={styles.sectionTitle}>联系客服</Text>
        <Pressable
          onPress={onCall}
          style={({ pressed }) => [styles.card, styles.contactRow, pressed && styles.pressedBg]}
        >
          <View style={styles.contactLeft}>
            <Ionicons name="call-outline" size={s(20)} color={colors.primary} />
            <View>
              <Text style={styles.contactLabel}>客服热线</Text>
              <Text style={styles.contactValue}>{SERVICE_PHONE}</Text>
            </View>
          </View>
          <Text style={styles.contactAction}>拨打</Text>
        </Pressable>

        <Text style={styles.sectionTitle}>意见反馈</Text>
        <View style={styles.card}>
          <TextInput
            style={styles.feedbackInput}
            placeholder="请描述您遇到的问题或建议"
            placeholderTextColor={colors.textMuted}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            maxLength={500}
          />
          <Text style={styles.counter}>{content.length}/500</Text>
        </View>
        <PrimaryButton
          title="提交反馈"
          loading={submitting}
          onPress={() => {
            void onSubmit()
          }}
          style={styles.submit}
        />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundSoft,
  },
  navBar: {
    height: s(48),
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: s(40),
    height: s(40),
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
  pressedBg: {
    backgroundColor: colors.backgroundSoft,
  },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: ms(17),
    fontWeight: "600",
    color: colors.text,
  },
  navRight: {
    width: s(40),
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
    marginTop: spacing.md,
    fontSize: ms(13),
    color: colors.textSecondary,
    fontWeight: "600",
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  faqBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  faqHead: {
    minHeight: s(50),
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  faqQ: {
    flex: 1,
    fontSize: ms(15),
    color: colors.text,
    fontWeight: "500",
  },
  faqA: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    fontSize: ms(13),
    lineHeight: ms(20),
    color: colors.textSecondary,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  contactLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  contactLabel: {
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  contactValue: {
    marginTop: s(2),
    fontSize: ms(16),
    fontWeight: "600",
    color: colors.text,
  },
  contactAction: {
    fontSize: ms(14),
    color: colors.primary,
    fontWeight: "600",
  },
  feedbackInput: {
    minHeight: s(120),
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    fontSize: ms(14),
    lineHeight: ms(20),
    color: colors.text,
  },
  counter: {
    textAlign: "right",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    fontSize: ms(12),
    color: colors.textMuted,
  },
  submit: {
    marginTop: spacing.lg,
  },
})
