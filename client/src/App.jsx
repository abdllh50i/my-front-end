import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, User, Zap, Mic, Paperclip } from 'lucide-react'
import { motion } from 'framer-motion'
import clsx from 'clsx'

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [pendingTeach, setPendingTeach] = useState(null) // السؤال اللي البوت ما فهمه
  const [isTeaching, setIsTeaching] = useState(false) // جاري التعليم/التدريب الآن
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading, isTeaching])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || isLoading || isTeaching) return

    const userMessage = { role: 'user', text }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('http://192.168.8.69:8000/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage.text }),
      })

      const data = await response.json()

      // نضيف رد البوت
      setMessages(prev => [
        ...prev,
        { role: 'bot', text: data.answer ?? '' },
      ])

      // لو البوت قال إنه يحتاج تعليم
      if (data.need_teach) {
        setPendingTeach(data.original || userMessage.text)
      } else {
        setPendingTeach(null)
      }
    } catch (error) {
      setMessages(prev => [
        ...prev,
        { role: 'bot', text: 'Error: Server not reachable.' },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const sendTeach = async () => {
    const text = input.trim()
    if (!text || !pendingTeach || isTeaching) return

    const userTeachMessage = {
      role: 'user',
      text: `تعليم البوت: "${text}"`,
    }

    setMessages(prev => [...prev, userTeachMessage])
    setInput('')
    setIsTeaching(true)

    try {
      const response = await fetch('http://192.168.8.69:8000/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: pendingTeach,
          answer: text,
        }),
      })

      const data = await response.json()

      setMessages(prev => [
        ...prev,
        {
          role: 'bot',
          text:
            data?.message ||
            'تم حفظ الرد وتعليم النموذج وإعادة تدريبه ✅',
        },
      ])

      // بعد ما يتعلم نرجع لوضع الدردشة العادي
      setPendingTeach(null)
    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          role: 'bot',
          text: 'صار خطأ أثناء التدريب، جرّب مرة ثانية لاحقًا.',
        },
      ])
    } finally {
      setIsTeaching(false)
    }
  }

  const handleSend = () => {
    if (pendingTeach) {
      sendTeach()
    } else {
      sendMessage()
    }
  }

  return (
    <div className="flex h-screen bg-bg overflow-hidden relative selection:bg-primary/30">
      {/* Animated Background Blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob"></div>
        <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-secondary/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-accent/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob animation-delay-4000"></div>
      </div>

      <div className="flex-1 flex flex-col h-full relative z-10 max-w-5xl mx-auto w-full">
        {/* Header */}
        <header className="h-24 flex items-center justify-between px-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/25">
              <Zap size={24} className="text-white fill-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">AURA AI</h1>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                <span className="text-xs text-gray-400 font-medium tracking-wide">
                  {isTeaching ? 'TRAINING MODEL...' : 'ONLINE'}
                </span>
              </div>
            </div>
          </div>

          {pendingTeach && (
            <div className="hidden sm:flex items-center text-xs text-gray-300 bg-white/5 px-4 py-2 rounded-full border border-white/10 shadow-lg">
              <span className="mr-1">🧠</span>
              <span>
                وضع التعليم مفعّل لسؤالك الأخير، اكتب الرد اللي تبيه تحت.
              </span>
            </div>
          )}
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 scroll-smooth">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-8 opacity-0 animate-[fadeIn_1s_ease-out_forwards]">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-primary to-accent blur-[60px] opacity-40 rounded-full"></div>
                <h2 className="relative text-6xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-400 tracking-tighter">
                  Hello.
                </h2>
              </div>
              <p className="text-xl text-gray-400 max-w-lg font-light">
                I am Aura. Your personal AI assistant. <br /> Ask me anything.
              </p>
            </div>
          ) : (
            <div className="space-y-8 pb-32">
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className={clsx(
                    'flex gap-5',
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  )}
                >
                  <div
                    className={clsx(
                      'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg',
                      msg.role === 'bot'
                        ? 'bg-gradient-to-br from-primary to-accent text-white'
                        : 'bg-gray-800 border border-white/10'
                    )}
                  >
                    {msg.role === 'bot' ? (
                      <Sparkles size={18} />
                    ) : (
                      <User size={18} />
                    )}
                  </div>

                  <div
                    className={clsx(
                      'p-6 rounded-[2rem] text-[16px] leading-relaxed shadow-2xl backdrop-blur-md max-w-[80%]',
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-primary to-primary/80 text-white rounded-tr-none'
                        : 'glass-morphism text-gray-100 rounded-tl-none border border-white/5'
                    )}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              ))}

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex gap-5"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 animate-spin">
                    <Sparkles size={18} className="text-white" />
                  </div>
                  <div className="glass-morphism px-6 py-4 rounded-[2rem] rounded-tl-none flex items-center gap-2">
                    <div
                      className="w-2 h-2 bg-white rounded-full animate-bounce"
                      style={{ animationDelay: '0s' }}
                    />
                    <div
                      className="w-2 h-2 bg-white rounded-full animate-bounce"
                      style={{ animationDelay: '0.2s' }}
                    />
                    <div
                      className="w-2 h-2 bg-white rounded-full animate-bounce"
                      style={{ animationDelay: '0.4s' }}
                    />
                  </div>
                </motion.div>
              )}

              {isTeaching && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex gap-5"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-secondary to-accent flex items-center justify-center flex-shrink-0 animate-pulse">
                    <Sparkles size={18} className="text-white" />
                  </div>
                  <div className="glass-morphism px-6 py-4 rounded-[2rem] rounded-tl-none text-sm text-gray-200">
                    جاري إعادة تدريب النموذج على الرد الجديد... ⏳
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area (Floating) */}
        <div className="absolute bottom-8 left-0 w-full px-4 sm:px-8">
          <div className="max-w-4xl mx-auto space-y-2">
            {pendingTeach && (
              <div className="text-xs text-gray-300 px-4">
                🧠 <span className="font-semibold">وضع التعليم مفعّل:</span>{' '}
                اكتب الرد اللي تبيه للبوت على سؤالك الأخير، وبعدين اضغط
                إرسال.
              </div>
            )}

            <div className="glass-morphism p-2 rounded-[2.5rem] flex items-center gap-2 shadow-2xl border border-white/10 relative overflow-hidden group">
              {/* Animated Border Gradient */}
              <div className="absolute inset-0 bg-gradient-to-r from-primary via-secondary to-accent opacity-0 group-hover:opacity-10 transition-opacity duration-500 pointer-events-none"></div>

              <button
                className="p-4 rounded-full hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                disabled={isLoading || isTeaching}
              >
                <Paperclip size={20} />
              </button>

              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder={
                  pendingTeach
                    ? 'اكتب الرد اللي تبيه البوت يتعلمه هنا...'
                    : 'Type your message...'
                }
                className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder-gray-500 text-lg px-2"
              />

              <button
                className="p-4 rounded-full hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                disabled={isLoading || isTeaching}
              >
                <Mic size={20} />
              </button>

              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading || isTeaching}
                className="p-4 bg-white text-black rounded-full hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 shadow-lg shadow-white/10"
              >
                <Send size={20} className="ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
