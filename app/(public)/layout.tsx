import { Toaster } from 'react-hot-toast'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'flex', flexDirection: 'column' }}>
      <Toaster position="top-right" />
      {children}
    </div>
  )
}
