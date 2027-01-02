"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUpRight, Check, Send } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { trackEvent } from "@/lib/track"
import styles from "./mmx.module.css"

// MMXの打ち上げは2026年10月20日(日本時間)を予定
const LAUNCH_DATE = new Date("2026-10-20T04:41:03+09:00")
const MMX_SITE_URL = "https://www.mmx.jaxa.jp/"

// Googleフォーム「MMXチームへの寄せ書きキャンペーン」の送信先と各項目のentry ID
const GOOGLE_FORM_ACTION =
  "https://docs.google.com/forms/u/0/d/e/1FAIpQLSdONvVqVtKrvOXeA98KbvNxc9zPXj6mhELyg0WJBCOe6gCeAQ/formResponse"
const ENTRY_NICKNAME = "entry.86454892" // ニックネーム
const ENTRY_MESSAGE = "entry.630086220" // 応援メッセージ
const ENTRY_ILLUSTRATION_URL = "entry.18610883" // 応援イラスト(アップロード画像のURLを記載)
const ENTRY_AGREEMENT = "entry.917446095" // 寄せ書きの内容公開への同意(チェックボックス)
const AGREEMENT_VALUE = "同意する"

const ILLUSTRATION_BUCKET = "MMX"
const MAX_FILE_SIZE_MB = 10

// 「応援コメント」一覧の公開表示。表示したい寄せ書きが増えたら
// 下の VOICES 配列に直接追加してください(image は任意、省略するとテキストのみ表示)。
const SHOW_VOICES = true

// 寄せ書きフォームの受付終了フラグ。true の間はボタンを無効化し、
// 「受付は終了しました」という案内に差し替える。
const FORM_CLOSED = true

type Voice = {
  name: string
  message?: string
  image?: string // public配下の画像パス。例: "/mmx-voices/01.jpg"
}

const VOICES: Voice[] = [
  { name: "タテモノ", message: "フォボスの地質から宇宙における謎を解明するべく生まれたMMX、まだ構想案の時から見ていました！\nついに打ち上げの時が来るんだな…と感慨深い思いでいっぱいです！\n頑張れ💪💪💪💪" },
  { name: "よちりん", message: "無事に帰還できることを願っています！世界初偉業に向けて、頑張ってください！" },
  { name: "匿名希望", message: "いろんな発見楽しみにしてます" },
  { name: "EVANEKO", message: "小学生の頃から待ってたMMXがついに打ち上げ…\n行ってらっしゃい！！" },
  { name: "ピヨチキ", message: "打ち上げ•探査成功をお祈りしています。\nMMXチームの皆様頑張ってください。" },
  { name: "マヌ〜ル", message: "Let's go MMX！！地球↔︎火星圏を目指せ！！\n科学的発見、工学的偉業を楽しみにしています。MMXに関わる全ての人を応援しています！" },
  { name: "iruka", message: "目指せ！世界初！\n日本は世界に誇れる！！！" },
  { name: "にと", message: "また5年後無事に会えますように\n頑張れ！MMX！" },
  { name: "TA", message: "応援してます！" },
  { name: "ミロク", message: "無事に帰っておいでー" },
  { name: "理系は日本の救世主", message: "天文学はロマンがあり、胸が躍ります。" },
  { name: "宮尾悠夢", message: "達成することを期待しています" },
  { name: "KI", message: "早大学院の学院祭で理科部の講演を聞いて知りました。応援してます" },
  { name: "匿名希望", message: "頑張ってください" },
  { name: "三日月シウ", message: "MMXの旅路に幸あれ！" },
  { name: "よるる", message: "今、5歳の息子と一緒にMMXを応援しています。帰還の頃には10歳。沢山の楽しみが待つ未来をくれることに感謝します。\n我が子に掛ける言葉と同じですが、楽しんでいってらっしゃいね。\nご武運がありますように。" },
  { name: "つくね", message: "火星圏には、なにがあるんだろう？ワクワクドキドキですね！MMX、そして携わる全ての皆様！応援していますo(^-^o三o^-^)o♪" },
  { name: "H.M@nagasaki", message: "MMXが無事打ちあがり、フォボスにたどり着き、サンプル採取に再考して戻ってくることをお祈りしています。頑張ってください。" },
  { name: "えねるふ", message: "MMXのミッションが成功すること、そして素晴らしい科学的成果が得られることを願っています！", image: "/mmx/1791895005747-2342bc8b-4faa-449f-93ab-9b563baf3e44.png" },
  { name: "みかん（３３−４）", message: "自分が昔はやぶさを見て宇宙を好きになったようにMMXも誰かのきっかけになったらいいなと思っています…がんばれ！MMX！！" },
  { name: "やまごん", message: "MMXの探査を心待ちにしていました！MMX探査機が見せてくれる火星と火星衛星の新たな景色を楽しみにしています。これからも応援しています！", image: "/mmx/1792099931994-c91b1100-8ee2-4b69-8131-23177e2b6b00.png" },
  { name: "蒼空", message: "MMXへ\n日本初のフォボスサンプルリターン!\nみんなの技術と期待を背負って頑張ってね! サンプルが帰ってくるのを5年後の地球で待っているよ\n安全にいってらっしゃい(*˙︶˙*)ﾉ\"" },
  { name: "くんちゃん", message: "いよいよですね！人類の叡智の結晶、ミッション成功の報を楽しみに待ってます。５年間の長旅、無事を祈ります。頑張れ、頑張れ！はや２を超えろ！" },
  { name: "あかね", message: "MMXを知ってから、宇宙探査に興味を持ち、楽しみが増えました。遠い火星圏を目指すこのミッションが、どんな景色や発見を私たちに届けてくれるのか、今からとても楽しみです。夢のある挑戦を続けるチームの皆様を、これからも応援しています！", image: "/mmx/1792162967789-eccac0b3-c56a-40a0-8ca1-fd07d00faf78.png" },
  { name: "航天", message: "打上げから火星圏への旅路、そして地球への帰還まで。MMXの長い旅路がすべて順調に進み、関係者の方々やファンの想いとともに、無事に地球へ帰ってこられますように！\n火星の衛星フォボスからサンプルを持ち帰るという、宇宙探査に新たな一歩を刻む歴史的な挑戦。その先に待つ世界初の成果を、今からとても楽しみにしています！\n\n数々の困難を乗り越え、たくさんの発見と夢を乗せて、どうか無事に帰還してください。\nグッドラック、MMX！地球から応援しています！" },
  { name: "そらQ君💫", message: "約四半世紀ぶりの火星圏探査機、めちゃくちゃ楽しみにしてます！！\n関係者の皆さん頑張ってください！！！" },
]

function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function Countdown() {
  // サーバー側レンダリングと初回描画を一致させるため、実際の値はマウント後に計算する
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, Date.now() - LAUNCH_DATE.getTime()))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const totalSeconds = remaining === null ? null : Math.floor(remaining / 1000)
  const days = totalSeconds === null ? null : Math.floor(totalSeconds / 86400)
  const hours = totalSeconds === null ? null : Math.floor((totalSeconds % 86400) / 3600)
  const minutes = totalSeconds === null ? null : Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds === null ? null : totalSeconds % 60
  const format = (value: number | null, digits: number) =>
    value === null ? "—".repeat(digits) : String(value).padStart(digits, "0")

  return (
    <div className={styles.countdown} aria-label="打ち上げ成功からの経過時間">
      <span>
        <b>{format(days, 2)}</b>
        <small>DAYS</small>
      </span>
      <i>:</i>
      <span>
        <b>{format(hours, 2)}</b>
        <small>HOURS</small>
      </span>
      <i>:</i>
      <span>
        <b>{format(minutes, 2)}</b>
        <small>MINUTES</small>
      </span>
      <i>:</i>
      <span>
        <b>{format(seconds, 2)}</b>
        <small>SECONDS</small>
      </span>
    </div>
  )
}

export default function MMXPageContent() {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const fileInputRef = useRef<HTMLInputElement>(null)

  const [showForm, setShowForm] = useState(false)
  const [nickname, setNickname] = useState("")
  const [message, setMessage] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState("")
  const [agreed, setAgreed] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [sent, setSent] = useState(false)

  // サーバー側レンダリングと初回描画を一致させるため、並び替えはマウント後に行う
  const [voiceOrder, setVoiceOrder] = useState(VOICES)
  useEffect(() => {
    setVoiceOrder(shuffle(VOICES))
  }, [])

  useEffect(() => {
    if (!sent) return
    const timer = window.setTimeout(() => setSent(false), 4000)
    return () => window.clearTimeout(timer)
  }, [sent])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null
    setFileError("")

    if (!selected) {
      setFile(null)
      return
    }

    if (!selected.type.startsWith("image/")) {
      setFileError("画像ファイルを選択してください。")
      e.target.value = ""
      return
    }

    if (selected.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setFileError(`ファイルサイズは${MAX_FILE_SIZE_MB}MB以内にしてください。`)
      e.target.value = ""
      return
    }

    if (!supabase) {
      setFileError("現在、画像アップロード機能は準備中です。しばらくしてから再度お試しください。")
      e.target.value = ""
      return
    }

    setFile(selected)
  }

  const uploadIllustration = async (): Promise<string> => {
    if (!file || !supabase) return ""

    const ext = file.name.includes(".") ? file.name.split(".").pop() : "png"
    const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`

    const { error } = await supabase.storage.from(ILLUSTRATION_BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    })
    if (error) throw error

    const { data } = supabase.storage.from(ILLUSTRATION_BUCKET).getPublicUrl(path)
    return data.publicUrl
  }

  const resetForm = () => {
    setNickname("")
    setMessage("")
    setFile(null)
    setFileError("")
    setSubmitError("")
    setAgreed(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError("")
    setIsSubmitting(true)

    try {
      const illustrationUrl = await uploadIllustration()

      const formData = new FormData()
      formData.append(ENTRY_NICKNAME, nickname)
      formData.append(ENTRY_MESSAGE, message)
      formData.append(ENTRY_ILLUSTRATION_URL, illustrationUrl)
      formData.append(ENTRY_AGREEMENT, AGREEMENT_VALUE)

      await fetch(GOOGLE_FORM_ACTION, {
        method: "POST",
        mode: "no-cors",
        body: formData,
      })

      resetForm()
      setShowForm(false)
      setSent(true)
      trackEvent("mmx_comment_submit")
    } catch (error) {
      console.error(error)
      setSubmitError("送信に失敗しました。時間をおいて再度お試しください。")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <a href="#top" className={styles.brand}>
          <span className={styles.brandMark}>
            <img src="/CB_icon.png" alt="Cosmo Base" />
          </span> 
          <span>
            Cosmo Base <em>×</em> MMX SUPPORT
          </span>
        </a>
        <div className={styles.navLinks}>
          <a href="#about">MMXについて</a>
          <a href="/mmx/detail">MMXガイド</a>
          <a href={MMX_SITE_URL} target="_blank" rel="noreferrer" className={styles.navCta}>
            MMXの詳細はこちら <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </nav>

      <section id="top" className={styles.hero}>
        <div className={styles.heroGrid} aria-hidden="true" />
        <div className={styles.orbit} aria-hidden="true" />
        <div className={`${styles.orbit} ${styles.orbitTwo}`} aria-hidden="true" />

        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span />A MESSAGE TO MARS
          </p>
          <h1>
            地球から、
            <br />
            <em>火星</em>へ。
          </h1>
          <p className={styles.heroLead}>MMXの挑戦を、みんなの声で応援しよう。</p>
          <button
            className={`${styles.primaryButton} ${styles.heroCta}`}
            onClick={() => setShowForm(true)}
            disabled={FORM_CLOSED}
          >
            <span className={styles.heroCtaLabel}>
              {FORM_CLOSED ? "受付は終了しました" : (
                <>応援コメントを打ち込む <ArrowUpRight aria-hidden="true" /></>
              )}
            </span>
            <span className={styles.heroDisclaimer}>
              {FORM_CLOSED ? (
                "たくさんの応援メッセージをいただき、ありがとうございました。"
              ) : (
                <>
                  この企画は、個人(FSIFメンバー)とCosmo Baseによる応援企画です。MMX公式のプロジェクトではありません。
                  <br />期限は<strong>10/16</strong>を予定しています。
                </>
              )}
            </span>
          </button>
          <div className={styles.scrollHint}>
            <ArrowDown aria-hidden="true" /> SCROLL TO EXPLORE
          </div>
        </div>

        <div className={styles.planet} aria-label="火星の衛星フォボス">
          <div className={styles.planetGlow} />
          <div className={styles.planetCore}>
            <img src="/PIA10369.jpg" alt="火星の衛星フォボス(NASA/JPL-Caltech/University of Arizona)" />
          </div>
        </div>

        <div className={styles.heroMeta}>
          <span>FSIF presents</span>
          <span>
            Martian Moons eXploration
          </span>
          <span>@NASA</span>
        </div>
      </section>

      <section className={styles.countdownSection}>
        <div>
          <p className={styles.eyebrow}>LAUNCH SUCCESS</p>
          <h2>打ち上げ成功から、</h2>
        </div>
        <Countdown />
        <p className={styles.launchNote}>※ 打ち上げ日時:2026年10月20日(日本時間)</p>
      </section>

      <section id="about" className={styles.about}>
        <div className={styles.sectionLabel}>
          01 <span>ABOUT MMX</span>
        </div>
        <div className={styles.aboutContent}>
          <div>
            <p className={styles.eyebrow}>MARS MOONS EXPLORATION</p>
            <h2>
              火星の衛星から、
              <br />
              <em>太陽系の起源</em>を探る。
            </h2>
          </div>
          <div className={styles.aboutText}>
            <p>
              MMX(Martian Moons eXploration)は、JAXAを中心に進める火星衛星探査計画です。火星の衛星フォボスからサンプルを持ち帰り、火星圏の謎と太陽系の成り立ちに迫ります。
            </p>
            <p>
              本企画は、個人(FSIFメンバー)とCosmo Baseが共催する、MMXへの応援プロジェクトです。MMX公式と共同で実施するものではありません。
            </p>
             <p>
              フォームの送信等不具合があった場合、ファイルのアップロードに失敗する場合は<span>fsif.official@gmail.com</span>までご連絡ください。
            </p>
            <div className={styles.noticeBox}>
              <strong>ご参加の前に</strong>
              <span>
                いただいたコメントが必ずMMX関係者へ届けられることを保証するものではありません。個人情報は入力せず、公開されてもよい内容のみお寄せください。
              </span>
            </div>
            <div className={styles.aboutLinks}>
              <a href={MMX_SITE_URL} target="_blank" rel="noreferrer" className={styles.textLink}>
                MMXの詳細はこちら <ArrowUpRight aria-hidden="true" />
              </a>
              <a href="/mmx/detail" className={styles.textLink}>
                MMXガイドを読む <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {SHOW_VOICES && (
        <section id="voices" className={styles.voices}>
          <div className={styles.sectionLabel}>
            02 <span>VOICES FROM EARTH</span>
          </div>
          <div className={styles.voicesHeading}>
            <div>
              <p className={styles.eyebrow}>YOUR MESSAGE MATTERS</p>
              <h2>
                みんなの声を、
                <br />
                <em>火星へ届けよう。</em>
              </h2>
            </div>
            <button className={styles.outlineButton} onClick={() => setShowForm(true)} disabled={FORM_CLOSED}>
              {FORM_CLOSED ? "受付は終了しました" : (<>コメントを送る <Send aria-hidden="true" /></>)}
            </button>
          </div>
          <div className={styles.voicesMarquee}>
            <div className={styles.voicesTrack}>
              {[...voiceOrder, ...voiceOrder].map((voice, index) => (
                <article className={styles.voiceCard} key={`${voice.name}-${index}`}>
                  {voice.image ? (
                    <img src={voice.image} alt={`${voice.name}さんからの応援イラスト`} />
                  ) : (
                    <Send aria-hidden="true" />
                  )}
                  {voice.message && <p>「{voice.message}」</p>}
                  <span>— {voice.name}</span>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className={styles.pageFooter}>
        <div className={styles.brand}>          
          <span className={styles.brandMark}>
            <img src="/FSIF.png" alt="FSIF" />
          </span> 
          <span>
            FSIF <em>×</em> MMX
          </span>
        </div>
        <p>宇宙を、みんなのものに。</p>
        <small>© 2026 Cosmo Base / FSIF — MMX SUPPORT PROJECT</small>
      </footer>

      {showForm && !FORM_CLOSED && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowForm(false)
          }}
        >
          <form className={styles.commentForm} onSubmit={handleSubmit}>
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => setShowForm(false)}
              aria-label="閉じる"
            >
              ×
            </button>
            <p className={styles.eyebrow}>LEAVE YOUR MARK</p>
            <h2>MMXチームへの寄せ書きキャンペーン</h2>
            <p className={styles.formNotice}>
              10月20日打ち上げ予定の火星衛星探査計画「MMX」探査機の旅路を応援しよう！
              <br />
              参加方法
              <br />
              ・応援メッセージ
              <br />
              ・応援イラスト(アナログ、デジタル問わず)
              <br />
              頂いた寄せ書きは、まとめてMMXチームの皆様へお届けする予定です。共催:Cosmo Base,FSIF
            </p>

            <label htmlFor="mmx-nickname">
              ニックネーム <span>*</span>
            </label>
            <p style={{ fontSize: 13, color: "#888" }}>
              頂いたメッセージと合わせて記載されるお名前です。匿名を希望される場合、「匿名希望」とお書きください。
            </p>
            <input
              id="mmx-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              maxLength={40}
              placeholder="宇宙 太郎"
            />

            <label htmlFor="mmx-message">応援メッセージ</label>
            <p style={{ fontSize: 13, color: "#888" }}>
              MMXチームの皆様への応援メッセージをご自由にお寄せください！
              <br />
              例:MMXの新しい発見に期待しています！
              <br />
              ※個人情報、誹謗中傷が含まれる記載はおやめください。
            </p>
            <textarea
              id="mmx-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={240}
              placeholder="例:MMXの新しい発見に期待しています！"
            />

            <label htmlFor="mmx-illustration">応援イラスト</label>
            <p style={{ fontSize: 13, color: "#888", lineHeight: 1.8 }}>
              【デジタルの場合】
              <br />
              正方形の画像で1000×1000px以上を目安にメッセージやイラストをお描きください。
              <br />
              <br />
              【アナログの場合】
              <br />
              正方形の中にメッセージやイラストを描いた後に、スマートフォン等で真上から撮影するか、コンビニ等でスキャンしてください。注意:サイズを合わせるために画像を縮小する可能性がありますので、細かすぎないよう留意していただきますようお願いします。
              <br />
              <br />
              撮影する際は、できるだけ明るい場所で、影が入らないようにしてください。
              <br />
              多少の傾きや明るさの違いなどは、こちらで調整しますのでご安心ください。
              <br />
              <br />
              ※個人情報、誹謗中傷を含むものや、公序良俗に反するものはおやめください。
            </p>
            <input id="mmx-illustration" ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} />
            {file && !fileError && <p style={{ fontSize: 11, color: "#555" }}>選択中: {file.name}</p>}
            {fileError && <p style={{ fontSize: 11, color: "#c0392b" }}>{fileError}</p>}

            <div className={styles.agreementBox}>
              <input
                id="mmx-agreement"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
              />
              <label htmlFor="mmx-agreement">
                寄せ書きの内容公開に同意いただける場合はチェックをお願いします。<span>*</span>
              </label>
            </div>

            {submitError && <p style={{ fontSize: 12, color: "#c0392b" }}>{submitError}</p>}

            <button className={styles.primaryButton} type="submit" disabled={isSubmitting}>
              {isSubmitting ? "送信中..." : "送信する"} <Send aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      {sent && (
        <div className={styles.toast} role="status">
          <Check aria-hidden="true" /> ご協力ありがとうございます！寄せ書きを受け付けました。まとめてMMXチームの皆様へお届けします。
        </div>
      )}
    </main>
  )
}

export { LAUNCH_DATE }
