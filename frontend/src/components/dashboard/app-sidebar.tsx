'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
	LayoutDashboard,
	Settings,
	Building2,
	Users,
	LogOut,
	ChevronLeft,
	ChevronRight,
	FolderKanban,
	Sun,
	Moon,
	Monitor,
	Palette,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	DropdownMenuSub,
	DropdownMenuSubTrigger,
	DropdownMenuSubContent,
	DropdownMenuGroup,
} from '@/components/ui/dropdown-menu'
import { useState } from 'react'
import { OrganizationSwitcher } from '@/components/organizations/organization-switcher'
import { useAuth } from '@/providers/auth-provider'
import { useTheme } from '@/providers/theme-provider'

const navigation = [
	{ name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
	{ name: 'Projects', href: '/projects', icon: FolderKanban },
	{ name: 'Team', href: '/team', icon: Users },
	{ name: 'Organizations', href: '/organizations', icon: Building2 },
]

export function AppSidebar() {
	const pathname = usePathname()
	const router = useRouter()
	const [collapsed, setCollapsed] = useState(false)
	const { user, signOut } = useAuth()
	const { theme, setTheme } = useTheme()

	const userName =
		user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
	const userEmail = user?.email || ''
	const userInitials = userName
		.split(' ')
		.map((n: string) => n[0])
		.join('')
		.toUpperCase()
		.slice(0, 2)

	const handleSettingsClick = () => {
		router.push('/settings')
	}

	return (
		<div
			className={cn(
				'flex h-full flex-col border-r bg-card transition-all duration-300',
				collapsed ? 'w-16' : 'w-64',
			)}
		>
			{/* Header - Organization Switcher */}
			<div className='flex h-auto min-h-16 items-center justify-between px-3 py-3 border-b'>
				{!collapsed ? (
					<OrganizationSwitcher className='flex-1' />
				) : (
					<Building2 className='h-5 w-5 text-muted-foreground mx-auto' />
				)}
				<Button
					variant='ghost'
					size='icon'
					onClick={() => setCollapsed(!collapsed)}
					className={cn('flex-shrink-0', !collapsed && 'ml-2')}
				>
					{collapsed ? (
						<ChevronRight className='h-4 w-4' />
					) : (
						<ChevronLeft className='h-4 w-4' />
					)}
				</Button>
			</div>

			{/* Navigation */}
			<nav className='flex-1 space-y-1 p-3'>
				{navigation.map((item) => {
					const isActive =
						pathname === item.href || pathname.startsWith(item.href + '/')
					const Icon = item.icon
					return (
						<Link
							key={item.name}
							href={item.href}
							className={cn(
								'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
								isActive
									? 'bg-primary text-primary-foreground'
									: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
							)}
							title={collapsed ? item.name : undefined}
						>
							<Icon className='h-5 w-5 flex-shrink-0' />
							{!collapsed && <span>{item.name}</span>}
						</Link>
					)
				})}

			</nav>

			{/* User Menu */}
			<div className='border-t p-3'>
				<DropdownMenu>
					<DropdownMenuTrigger
						className={cn(
							'flex w-full items-center gap-3 rounded-lg border-none bg-transparent px-3 py-2 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
							collapsed && 'justify-center',
						)}
					>
						<Avatar className='h-8 w-8 flex-shrink-0'>
							<AvatarImage src={user?.user_metadata?.avatar_url} />
							<AvatarFallback>{userInitials}</AvatarFallback>
						</Avatar>
						{!collapsed && (
							<div className='flex flex-col items-start text-left min-w-0'>
								<span className='text-sm font-medium truncate max-w-full'>
									{userName}
								</span>
								<span className='text-xs text-muted-foreground truncate max-w-full'>
									{userEmail}
								</span>
							</div>
						)}
					</DropdownMenuTrigger>
					<DropdownMenuContent align='end' className='w-56'>
						<DropdownMenuGroup>
							<DropdownMenuLabel>My Account</DropdownMenuLabel>
						</DropdownMenuGroup>
						<DropdownMenuSeparator />

						{/* Settings */}
						<DropdownMenuItem onClick={handleSettingsClick}>
							<Settings className='mr-2 h-4 w-4' />
							Settings
						</DropdownMenuItem>

						{/* Theme Submenu */}
						<DropdownMenuSub>
							<DropdownMenuSubTrigger>
								<Palette className='mr-2 h-4 w-4' />
								Theme
							</DropdownMenuSubTrigger>
							<DropdownMenuSubContent>
								<DropdownMenuItem onClick={() => setTheme('light')}>
									<Sun className='mr-2 h-4 w-4' />
									Light
									{theme === 'light' && (
										<span className='ml-auto text-primary'>✓</span>
									)}
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setTheme('dark')}>
									<Moon className='mr-2 h-4 w-4' />
									Dark
									{theme === 'dark' && (
										<span className='ml-auto text-primary'>✓</span>
									)}
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setTheme('system')}>
									<Monitor className='mr-2 h-4 w-4' />
									System
									{theme === 'system' && (
										<span className='ml-auto text-primary'>✓</span>
									)}
								</DropdownMenuItem>
							</DropdownMenuSubContent>
						</DropdownMenuSub>

						<DropdownMenuSeparator />

						{/* Logout */}
						<DropdownMenuItem
							className='text-destructive focus:text-destructive'
							onClick={() => signOut()}
						>
							<LogOut className='mr-2 h-4 w-4' />
							Log out
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		</div>
	)
}
