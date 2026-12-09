'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Package, ShoppingBag, Image as ImageIcon, Settings, Tag, Star, Mail, FolderTree, Bell, AlertTriangle, Truck, CreditCard, Users, ShieldCheck, Palette, Flower2, Wallet } from 'lucide-react'
import { useAdminPath } from './AdminPathContext'

// Paths are relative to the admin address (which each merchant can rename)
const nav = [
  { rel: '',               icon: LayoutDashboard, label: 'Dashboard'   },
  { rel: '/products',      icon: Package,         label: 'Products'    },
  { rel: '/categories',    icon: FolderTree,      label: 'Categories'  },
  { rel: '/orders',        icon: ShoppingBag,     label: 'Orders'      },
  { rel: '/customers',     icon: Users,           label: 'Customers'   },
  { rel: '/fraud-check',   icon: ShieldCheck,     label: 'Fraud check' },
  { rel: '/delivery',      icon: Truck,           label: 'Delivery'    },
  { rel: '/payments',      icon: CreditCard,      label: 'Online Payments' },
  { rel: '/coupons',       icon: Tag,             label: 'Coupons'     },
  { rel: '/reviews',       icon: Star,            label: 'Reviews'     },
  { rel: '/contact',       icon: Mail,            label: 'Messages'    },
  { rel: '/notifications', icon: Bell,            label: 'Notifications' },
  { rel: '/errors',        icon: AlertTriangle,   label: 'Error Log'   },
  { rel: '/hero',          icon: ImageIcon,       label: 'Hero'        },
  { rel: '/themes',        icon: Palette,         label: 'Themes'      },
  { rel: '/logo',          icon: Flower2,         label: 'Logo studio' },
  { rel: '/billing',       icon: Wallet,          label: 'Billing'     },
  { rel: '/settings',      icon: Settings,        label: 'Settings'    },
]

export default function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname()
  const adminPath = useAdminPath()
  const [newMessages, setNewMessages] = useState(0)

  useEffect(() => {
    fetch('/api/admin/contact')
      .then(res => res.ok ? res.json() : [])
      .then(data => { if (Array.isArray(data)) setNewMessages(data.filter(m => m.status === 'new').length) })
      .catch(() => {})
  }, [path])

  return (
    <aside className="h-full w-full bg-surface-0 border-r border-surface-200 flex flex-col">
      <div className="px-5 h-16 flex flex-col justify-center border-b border-surface-200">
        <p className="font-display text-lg font-semibold tracking-tight text-ink-primary leading-tight">Elyvate</p>
        <p className="text-[11px] text-ink-muted">Admin panel</p>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {nav.map(({ rel, icon: Icon, label }) => {
          const href = `/${adminPath}${rel}`
          const active = path === href || (rel !== '' && path.startsWith(href))
          return (
            <Link key={href} href={href} onClick={onNavigate} className={`press flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${active ? 'bg-surface-100 text-ink-primary shadow-xs' : 'text-ink-secondary hover:bg-surface-50 hover:text-ink-primary'}`}>
              <Icon size={16} className={active ? 'text-ink-primary' : 'text-ink-muted'} />
              <span className="flex-1">{label}</span>
              {label === 'Messages' && newMessages > 0 && (
                <span className="px-1.5 py-0.5 rounded-lg text-[11px] font-semibold bg-amber-100 text-amber-700">{newMessages}</span>
              )}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
