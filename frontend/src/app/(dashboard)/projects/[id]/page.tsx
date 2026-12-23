'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '@/components/ui/tooltip'
import {
	ArrowLeft,
	Plus,
	Loader2,
	CheckCircle2,
	Circle,
	Clock,
	Trash2,
	Calendar,
	User,
	Flag,
	Pencil,
} from 'lucide-react'
import { useOrganization } from '@/providers/organization-provider'
import { useAuth } from '@/providers/auth-provider'
import api from '@/lib/api/client'
import { toast } from 'sonner'
import { NoOrganization } from '@/components/organizations/no-organization'
import { getErrorMessage, getErrorStatus } from '@/lib/api/errors'

interface Task {
	id: string
	title: string
	description: string | null
	status: 'todo' | 'in_progress' | 'done'
	priority: 'low' | 'medium' | 'high'
	dueDate: string | null
	createdAt: string
	assignee?: {
		id: string
		fullName: string | null
		avatarUrl: string | null
	} | null
	creator?: {
		id: string
		fullName: string | null
	}
}

interface Project {
	id: string
	name: string
	description: string | null
	status: 'active' | 'completed' | 'archived'
	taskCount: number
	createdAt: string
}

const priorityConfig = {
	low: { label: 'Low', color: 'bg-blue-100 text-blue-800' },
	medium: { label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
	high: { label: 'High', color: 'bg-red-100 text-red-800' },
}

export default function ProjectDetailPage() {
	const params = useParams()
	const router = useRouter()
	const projectId = params.id as string
	const { currentOrganization } = useOrganization()
	const { user } = useAuth()

	const [project, setProject] = useState<Project | null>(null)
	const [tasks, setTasks] = useState<Task[]>([])
	const [loading, setLoading] = useState(true)
	const [createDialogOpen, setCreateDialogOpen] = useState(false)
	const [creating, setCreating] = useState(false)
	const [newTask, setNewTask] = useState({
		title: '',
		description: '',
		priority: 'medium' as 'low' | 'medium' | 'high',
	})

	const loadData = async () => {
		if (!currentOrganization) return

		try {
			setLoading(true)
			const [projectRes, tasksRes] = await Promise.all([
				api.get(`/organizations/${currentOrganization.id}/projects/${projectId}`),
				api.get(`/organizations/${currentOrganization.id}/projects/${projectId}/tasks`),
			])
			setProject(projectRes.data)
			setTasks(tasksRes.data.data || [])
		} catch (error) {
			console.error('Error loading project:', error)
			if (getErrorStatus(error) === 404) {
				toast.error('Project not found')
				router.push('/projects')
			} else {
				toast.error('Failed to load project')
			}
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		if (currentOrganization && projectId) {
			loadData()
		}
	}, [currentOrganization, projectId])

	const handleCreateTask = async () => {
		if (!currentOrganization || !newTask.title.trim()) return

		try {
			setCreating(true)
			await api.post(
				`/organizations/${currentOrganization.id}/projects/${projectId}/tasks`,
				{
					title: newTask.title.trim(),
					description: newTask.description.trim() || undefined,
					priority: newTask.priority,
				},
			)
			toast.success('Task created successfully')
			setCreateDialogOpen(false)
			setNewTask({ title: '', description: '', priority: 'medium' })
			loadData()
		} catch (error) {
			console.error('Error creating task:', error)
			toast.error(getErrorMessage(error, 'Failed to create task'))
		} finally {
			setCreating(false)
		}
	}

	const handleUpdateTaskStatus = async (taskId: string, newStatus: Task['status']) => {
		if (!currentOrganization) return

		try {
			await api.patch(
				`/organizations/${currentOrganization.id}/projects/${projectId}/tasks/${taskId}`,
				{ status: newStatus },
			)
			setTasks(tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)))
			toast.success('Task updated')
		} catch (error) {
			console.error('Error updating task:', error)
			toast.error(getErrorMessage(error, 'Failed to update task'))
		}
	}

	const handleDeleteTask = async (taskId: string) => {
		if (!currentOrganization) return
		if (!confirm('Are you sure you want to delete this task?')) return

		try {
			await api.delete(
				`/organizations/${currentOrganization.id}/projects/${projectId}/tasks/${taskId}`,
			)
			toast.success('Task deleted')
			loadData()
		} catch (error) {
			console.error('Error deleting task:', error)
			toast.error(getErrorMessage(error, 'Failed to delete task'))
		}
	}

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

	if (!project) {
		return (
			<div className='flex items-center justify-center h-96'>
				<p className='text-muted-foreground'>Project not found</p>
			</div>
		)
	}

	// Group tasks by status
	const todoTasks = tasks.filter((t) => t.status === 'todo')
	const inProgressTasks = tasks.filter((t) => t.status === 'in_progress')
	const doneTasks = tasks.filter((t) => t.status === 'done')

	return (
		<div className='space-y-6'>
			<div className='flex items-center gap-4'>
				<Link href='/projects'>
					<Button variant='ghost' size='icon'>
						<ArrowLeft className='h-4 w-4' />
					</Button>
				</Link>
				<div className='flex-1'>
					<h1 className='text-3xl font-bold tracking-tight'>{project.name}</h1>
					<p className='text-muted-foreground'>
						{project.description || 'No description'}
					</p>
				</div>
				<Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
					<DialogTrigger
						render={
							<Button>
								<Plus className='mr-2 h-4 w-4' />
								Add Task
							</Button>
						}
					/>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Create New Task</DialogTitle>
							<DialogDescription>
								Add a new task to this project
							</DialogDescription>
						</DialogHeader>
						<div className='space-y-4 py-4'>
							<div className='space-y-2'>
								<Label htmlFor='title'>Task Title</Label>
								<Input
									id='title'
									placeholder='Enter task title'
									value={newTask.title}
									onChange={(e) =>
										setNewTask({ ...newTask, title: e.target.value })
									}
								/>
							</div>
							<div className='space-y-2'>
								<Label htmlFor='description'>Description (optional)</Label>
								<Textarea
									id='description'
									placeholder='Describe the task'
									value={newTask.description}
									onChange={(e) =>
										setNewTask({ ...newTask, description: e.target.value })
									}
								/>
							</div>
							<div className='space-y-2'>
								<Label htmlFor='priority'>Priority</Label>
								<Select
									value={newTask.priority}
									onValueChange={(value) =>
										value && setNewTask({ ...newTask, priority: value as 'low' | 'medium' | 'high' })
									}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value='low'>Low</SelectItem>
										<SelectItem value='medium'>Medium</SelectItem>
										<SelectItem value='high'>High</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
						<DialogFooter>
							<Button
								variant='outline'
								onClick={() => setCreateDialogOpen(false)}
							>
								Cancel
							</Button>
							<Button
								onClick={handleCreateTask}
								disabled={creating || !newTask.title.trim()}
							>
								{creating && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
								Create Task
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>

			{/* Kanban-style columns */}
			<div className='grid gap-6 md:grid-cols-3'>
				{/* To Do */}
				<Card>
					<CardHeader className='pb-3'>
						<CardTitle className='flex items-center gap-2 text-lg'>
							<Circle className='h-4 w-4 text-gray-500' />
							To Do ({todoTasks.length})
						</CardTitle>
					</CardHeader>
					<CardContent className='space-y-3'>
						{todoTasks.length === 0 ? (
							<p className='text-sm text-muted-foreground text-center py-4'>
								No tasks
							</p>
						) : (
							todoTasks.map((task) => (
								<TaskCard
									key={task.id}
									task={task}
									currentUserId={user?.id}
									onStatusChange={handleUpdateTaskStatus}
									onDelete={handleDeleteTask}
								/>
							))
						)}
					</CardContent>
				</Card>

				{/* In Progress */}
				<Card>
					<CardHeader className='pb-3'>
						<CardTitle className='flex items-center gap-2 text-lg'>
							<Clock className='h-4 w-4 text-yellow-500' />
							In Progress ({inProgressTasks.length})
						</CardTitle>
					</CardHeader>
					<CardContent className='space-y-3'>
						{inProgressTasks.length === 0 ? (
							<p className='text-sm text-muted-foreground text-center py-4'>
								No tasks
							</p>
						) : (
							inProgressTasks.map((task) => (
								<TaskCard
									key={task.id}
									task={task}
									currentUserId={user?.id}
									onStatusChange={handleUpdateTaskStatus}
									onDelete={handleDeleteTask}
								/>
							))
						)}
					</CardContent>
				</Card>

				{/* Done */}
				<Card>
					<CardHeader className='pb-3'>
						<CardTitle className='flex items-center gap-2 text-lg'>
							<CheckCircle2 className='h-4 w-4 text-green-500' />
							Done ({doneTasks.length})
						</CardTitle>
					</CardHeader>
					<CardContent className='space-y-3'>
						{doneTasks.length === 0 ? (
							<p className='text-sm text-muted-foreground text-center py-4'>
								No tasks
							</p>
						) : (
							doneTasks.map((task) => (
								<TaskCard
									key={task.id}
									task={task}
									currentUserId={user?.id}
									onStatusChange={handleUpdateTaskStatus}
									onDelete={handleDeleteTask}
								/>
							))
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	)
}

function TaskCard({
	task,
	currentUserId,
	onStatusChange,
	onDelete,
}: {
	task: Task
	currentUserId?: string
	onStatusChange: (id: string, status: Task['status']) => void
	onDelete: (id: string) => void
}) {
	const priority = priorityConfig[task.priority]

	// Permission checks based on CASL rules
	const isCreator = currentUserId && task.creator?.id === currentUserId
	const isAssignee = currentUserId && task.assignee?.id === currentUserId
	const canUpdate = isCreator || isAssignee
	const canDelete = isCreator

	// Get initials for avatar fallback
	const getInitials = (name: string | null | undefined) => {
		if (!name) return '?'
		return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
	}

	return (
		<div className='group relative p-4 border rounded-xl bg-card hover:shadow-md transition-all duration-200 hover:border-primary/20'>
			{/* Priority indicator bar */}
			<div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${
				task.priority === 'high' ? 'bg-red-500' :
				task.priority === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'
			}`} />

			{/* Header with title and actions */}
			<div className='flex items-start justify-between gap-3 pl-2'>
				<div className='flex-1 min-w-0'>
					<p className='font-semibold text-sm leading-tight'>{task.title}</p>
					{task.description && (
						<p className='text-xs text-muted-foreground line-clamp-2 mt-1.5'>
							{task.description}
						</p>
					)}
				</div>

				{/* Actions - only show if user has permission */}
				<div className='flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity'>
					{canDelete && (
						<Tooltip>
							<TooltipTrigger
								render={
									<Button
										variant='ghost'
										size='icon'
										className='h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10'
										onClick={() => onDelete(task.id)}
									>
										<Trash2 className='h-3.5 w-3.5' />
									</Button>
								}
							/>
							<TooltipContent>Delete task</TooltipContent>
						</Tooltip>
					)}
				</div>
			</div>

			{/* Metadata badges */}
			<div className='flex items-center gap-2 mt-3 pl-2 flex-wrap'>
				<Badge variant='outline' className={`text-[10px] px-2 py-0.5 ${priority.color}`}>
					<Flag className='h-2.5 w-2.5 mr-1' />
					{priority.label}
				</Badge>

				{task.dueDate && (
					<Badge variant='outline' className='text-[10px] px-2 py-0.5'>
						<Calendar className='h-2.5 w-2.5 mr-1' />
						{new Date(task.dueDate).toLocaleDateString()}
					</Badge>
				)}
			</div>

			{/* Users section */}
			<div className='flex items-center justify-between mt-4 pt-3 border-t pl-2'>
				<div className='flex items-center gap-3'>
					{/* Creator */}
					{task.creator && (
						<Tooltip>
							<TooltipTrigger
								render={
									<div className='flex items-center gap-1.5 cursor-pointer'>
										<div className='relative'>
											<Avatar className='h-6 w-6 border-2 border-background'>
												<AvatarFallback className='text-[10px] bg-blue-100 text-blue-700'>
													{getInitials(task.creator.fullName)}
												</AvatarFallback>
											</Avatar>
											<div className='absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-blue-500 border-2 border-background flex items-center justify-center'>
												<Pencil className='h-1.5 w-1.5 text-white' />
											</div>
										</div>
									</div>
								}
							/>
							<TooltipContent>
								<p className='text-xs'>Created by <strong>{task.creator.fullName || 'Unknown'}</strong></p>
							</TooltipContent>
						</Tooltip>
					)}

					{/* Assignee */}
					{task.assignee && (
						<Tooltip>
							<TooltipTrigger
								render={
									<div className='flex items-center gap-1.5 cursor-pointer'>
										<div className='relative'>
											<Avatar className='h-6 w-6 border-2 border-background'>
												<AvatarImage src={task.assignee.avatarUrl || undefined} />
												<AvatarFallback className='text-[10px] bg-green-100 text-green-700'>
													{getInitials(task.assignee.fullName)}
												</AvatarFallback>
											</Avatar>
											<div className='absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-background flex items-center justify-center'>
												<User className='h-1.5 w-1.5 text-white' />
											</div>
										</div>
									</div>
								}
							/>
							<TooltipContent>
								<p className='text-xs'>Assigned to <strong>{task.assignee.fullName || 'Unknown'}</strong></p>
							</TooltipContent>
						</Tooltip>
					)}

					{/* Show "you" indicator */}
					{(isCreator || isAssignee) && (
						<Badge variant='secondary' className='text-[10px] px-1.5 py-0 h-5'>
							{isCreator && isAssignee ? 'You (both)' : isCreator ? 'You created' : 'Assigned to you'}
						</Badge>
					)}
				</div>
			</div>

			{/* Status selector - only enabled if user can update */}
			<div className='mt-3 pl-2'>
				{canUpdate ? (
					<Select
						value={task.status}
						onValueChange={(value) => value && onStatusChange(task.id, value as Task['status'])}
					>
						<SelectTrigger className='h-8 text-xs'>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value='todo'>To Do</SelectItem>
							<SelectItem value='in_progress'>In Progress</SelectItem>
							<SelectItem value='done'>Done</SelectItem>
						</SelectContent>
					</Select>
				) : (
					<div className='h-8 px-3 flex items-center rounded-md bg-muted/50 text-xs text-muted-foreground'>
						<span className='capitalize'>{task.status.replace('_', ' ')}</span>
						<span className='ml-auto text-[10px]'>View only</span>
					</div>
				)}
			</div>
		</div>
	)
}
