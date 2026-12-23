'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
	FolderKanban,
	CheckCircle2,
	Clock,
	Circle,
	Plus,
	ArrowRight,
	Calendar,
	Flag,
	Loader2,
	ListTodo,
} from 'lucide-react'
import { useOrganization } from '@/providers/organization-provider'
import api from '@/lib/api/client'
import { NoOrganization } from '@/components/organizations/no-organization'

interface Project {
	id: string
	name: string
	status: 'active' | 'completed' | 'archived'
	taskCount?: number
	createdAt: string
}

interface Task {
	id: string
	title: string
	status: 'todo' | 'in_progress' | 'done'
	priority: 'low' | 'medium' | 'high'
	dueDate: string | null
	projectId: string
	project?: { id: string; name: string }
}

interface DashboardStats {
	totalProjects: number
	activeProjects: number
	totalTasks: number
	todoTasks: number
	inProgressTasks: number
	doneTasks: number
}

const priorityColors = {
	low: 'bg-blue-100 text-blue-800',
	medium: 'bg-yellow-100 text-yellow-800',
	high: 'bg-red-100 text-red-800',
}

const statusIcons = {
	todo: Circle,
	in_progress: Clock,
	done: CheckCircle2,
}

export default function DashboardPage() {
	const { currentOrganization } = useOrganization()
	const [loading, setLoading] = useState(true)
	const [stats, setStats] = useState<DashboardStats>({
		totalProjects: 0,
		activeProjects: 0,
		totalTasks: 0,
		todoTasks: 0,
		inProgressTasks: 0,
		doneTasks: 0,
	})
	const [recentProjects, setRecentProjects] = useState<Project[]>([])
	const [pendingTasks, setPendingTasks] = useState<Task[]>([])

	const loadDashboardData = async () => {
		if (!currentOrganization) return

		try {
			setLoading(true)

			// Fetch projects
			const projectsRes = await api.get(
				`/organizations/${currentOrganization.id}/projects`,
			)
			const projects: Project[] = projectsRes.data.data || []

			// Calculate project stats
			const activeProjects = projects.filter((p) => p.status === 'active')

			// Fetch tasks from all projects
			let allTasks: Task[] = []
			for (const project of activeProjects.slice(0, 5)) {
				try {
					const tasksRes = await api.get(
						`/organizations/${currentOrganization.id}/projects/${project.id}/tasks`,
					)
					const tasks = (tasksRes.data.data || []).map((t: Task) => ({
						...t,
						project: { id: project.id, name: project.name },
					}))
					allTasks = [...allTasks, ...tasks]
				} catch {
					// Skip if error
				}
			}

			// Calculate task stats
			const todoTasks = allTasks.filter((t) => t.status === 'todo')
			const inProgressTasks = allTasks.filter((t) => t.status === 'in_progress')
			const doneTasks = allTasks.filter((t) => t.status === 'done')

			// Get pending tasks (not done), sorted by priority and due date
			const pending = allTasks
				.filter((t) => t.status !== 'done')
				.sort((a, b) => {
					const priorityOrder = { high: 0, medium: 1, low: 2 }
					return priorityOrder[a.priority] - priorityOrder[b.priority]
				})
				.slice(0, 5)

			setStats({
				totalProjects: projects.length,
				activeProjects: activeProjects.length,
				totalTasks: allTasks.length,
				todoTasks: todoTasks.length,
				inProgressTasks: inProgressTasks.length,
				doneTasks: doneTasks.length,
			})
			setRecentProjects(projects.slice(0, 4))
			setPendingTasks(pending)
		} catch (error) {
			console.error('Error loading dashboard:', error)
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		if (currentOrganization) {
			loadDashboardData()
		}
	}, [currentOrganization])

	if (!currentOrganization) {
		return (
			<NoOrganization />
		)
	}

	if (loading) {
		return (
			<div className='flex items-center justify-center h-96'>
				<Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
			</div>
		)
	}

	const completionRate =
		stats.totalTasks > 0
			? Math.round((stats.doneTasks / stats.totalTasks) * 100)
			: 0

	return (
		<div className='space-y-6'>
			{/* Header */}
			<div className='flex items-center justify-between'>
				<div>
					<h1 className='text-3xl font-bold tracking-tight'>Dashboard</h1>
					<p className='text-muted-foreground'>
						Overview of your projects and tasks in {currentOrganization.name}
					</p>
				</div>
				<Link href='/projects'>
					<Button>
						<Plus className='mr-2 h-4 w-4' />
						New Project
					</Button>
				</Link>
			</div>

			{/* Stats Cards */}
			<div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
				<Card>
					<CardHeader className='flex flex-row items-center justify-between pb-2'>
						<CardTitle className='text-sm font-medium'>
							Total Projects
						</CardTitle>
						<FolderKanban className='h-4 w-4 text-muted-foreground' />
					</CardHeader>
					<CardContent>
						<div className='text-2xl font-bold'>{stats.totalProjects}</div>
						<p className='text-xs text-muted-foreground'>
							{stats.activeProjects} active
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className='flex flex-row items-center justify-between pb-2'>
						<CardTitle className='text-sm font-medium'>To Do</CardTitle>
						<Circle className='h-4 w-4 text-muted-foreground' />
					</CardHeader>
					<CardContent>
						<div className='text-2xl font-bold'>{stats.todoTasks}</div>
						<p className='text-xs text-muted-foreground'>tasks pending</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className='flex flex-row items-center justify-between pb-2'>
						<CardTitle className='text-sm font-medium'>In Progress</CardTitle>
						<Clock className='h-4 w-4 text-yellow-500' />
					</CardHeader>
					<CardContent>
						<div className='text-2xl font-bold'>{stats.inProgressTasks}</div>
						<p className='text-xs text-muted-foreground'>tasks ongoing</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className='flex flex-row items-center justify-between pb-2'>
						<CardTitle className='text-sm font-medium'>Completed</CardTitle>
						<CheckCircle2 className='h-4 w-4 text-green-500' />
					</CardHeader>
					<CardContent>
						<div className='text-2xl font-bold'>{stats.doneTasks}</div>
						<p className='text-xs text-muted-foreground'>
							{completionRate}% completion rate
						</p>
					</CardContent>
				</Card>
			</div>

			{/* Progress Overview */}
			{stats.totalTasks > 0 && (
				<Card>
					<CardHeader className='pb-2'>
						<CardTitle className='text-sm font-medium'>
							Overall Progress
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className='flex items-center gap-4'>
							<Progress value={completionRate} className='flex-1' />
							<span className='text-sm font-medium'>{completionRate}%</span>
						</div>
						<div className='flex gap-4 mt-3 text-xs text-muted-foreground'>
							<span className='flex items-center gap-1'>
								<Circle className='h-3 w-3' /> To Do: {stats.todoTasks}
							</span>
							<span className='flex items-center gap-1'>
								<Clock className='h-3 w-3 text-yellow-500' /> In Progress:{' '}
								{stats.inProgressTasks}
							</span>
							<span className='flex items-center gap-1'>
								<CheckCircle2 className='h-3 w-3 text-green-500' /> Done:{' '}
								{stats.doneTasks}
							</span>
						</div>
					</CardContent>
				</Card>
			)}

			<div className='grid gap-6 md:grid-cols-2'>
				{/* Recent Projects */}
				<Card>
					<CardHeader>
						<div className='flex items-center justify-between'>
							<CardTitle className='flex items-center gap-2'>
								<FolderKanban className='h-5 w-5' />
								Recent Projects
							</CardTitle>
							<Link href='/projects'>
								<Button variant='ghost' size='sm'>
									View all
									<ArrowRight className='ml-1 h-4 w-4' />
								</Button>
							</Link>
						</div>
						<CardDescription>Your latest projects</CardDescription>
					</CardHeader>
					<CardContent>
						{recentProjects.length === 0 ? (
							<div className='text-center py-8'>
								<FolderKanban className='h-10 w-10 mx-auto text-muted-foreground mb-2' />
								<p className='text-sm text-muted-foreground'>
									No projects yet
								</p>
								<Link href='/projects'>
									<Button variant='outline' size='sm' className='mt-2'>
										Create your first project
									</Button>
								</Link>
							</div>
						) : (
							<div className='space-y-3'>
								{recentProjects.map((project) => (
									<Link
										key={project.id}
										href={`/projects/${project.id}`}
										className='block'
									>
										<div className='flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors'>
											<div className='flex items-center gap-3'>
												<div className='h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center'>
													<FolderKanban className='h-4 w-4 text-primary' />
												</div>
												<div>
													<p className='font-medium text-sm'>{project.name}</p>
													<p className='text-xs text-muted-foreground'>
														{project.status}
													</p>
												</div>
											</div>
											<ArrowRight className='h-4 w-4 text-muted-foreground' />
										</div>
									</Link>
								))}
							</div>
						)}
					</CardContent>
				</Card>

				{/* Pending Tasks */}
				<Card>
					<CardHeader>
						<div className='flex items-center justify-between'>
							<CardTitle className='flex items-center gap-2'>
								<ListTodo className='h-5 w-5' />
								Pending Tasks
							</CardTitle>
						</div>
						<CardDescription>Tasks that need attention</CardDescription>
					</CardHeader>
					<CardContent>
						{pendingTasks.length === 0 ? (
							<div className='text-center py-8'>
								<CheckCircle2 className='h-10 w-10 mx-auto text-green-500 mb-2' />
								<p className='text-sm text-muted-foreground'>
									All caught up! No pending tasks.
								</p>
							</div>
						) : (
							<div className='space-y-3'>
								{pendingTasks.map((task) => {
									const StatusIcon = statusIcons[task.status]
									return (
										<Link
											key={task.id}
											href={`/projects/${task.project?.id || task.projectId}`}
											className='block'
										>
											<div className='flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors'>
												<StatusIcon
													className={`h-4 w-4 mt-0.5 ${
														task.status === 'in_progress'
															? 'text-yellow-500'
															: 'text-muted-foreground'
													}`}
												/>
												<div className='flex-1 min-w-0'>
													<p className='font-medium text-sm truncate'>
														{task.title}
													</p>
													<p className='text-xs text-muted-foreground'>
														{task.project?.name}
													</p>
												</div>
												<div className='flex flex-col items-end gap-1'>
													<Badge
														variant='outline'
														className={`text-xs ${priorityColors[task.priority]}`}
													>
														<Flag className='h-2.5 w-2.5 mr-1' />
														{task.priority}
													</Badge>
													{task.dueDate && (
														<span className='text-xs text-muted-foreground flex items-center gap-1'>
															<Calendar className='h-3 w-3' />
															{new Date(task.dueDate).toLocaleDateString()}
														</span>
													)}
												</div>
											</div>
										</Link>
									)
								})}
							</div>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	)
}
