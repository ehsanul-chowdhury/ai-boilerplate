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
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
	FolderKanban,
	Plus,
	Loader2,
	CheckCircle2,
	Archive,
	Circle,
	Trash2,
} from 'lucide-react'
import { useOrganization } from '@/providers/organization-provider'
import api from '@/lib/api/client'
import { toast } from 'sonner'
import { NoOrganization } from '@/components/organizations/no-organization'
import { getErrorMessage } from '@/lib/api/errors'

interface Project {
	id: string
	name: string
	description: string | null
	status: 'active' | 'completed' | 'archived'
	taskCount?: number
	createdAt: string
	creator?: {
		id: string
		fullName: string | null
		avatarUrl: string | null
	}
}

const statusConfig = {
	active: { label: 'Active', icon: Circle, color: 'bg-green-100 text-green-800' },
	completed: { label: 'Completed', icon: CheckCircle2, color: 'bg-blue-100 text-blue-800' },
	archived: { label: 'Archived', icon: Archive, color: 'bg-gray-100 text-gray-800' },
}

export default function ProjectsPage() {
	const { currentOrganization } = useOrganization()
	const [projects, setProjects] = useState<Project[]>([])
	const [loading, setLoading] = useState(true)
	const [createDialogOpen, setCreateDialogOpen] = useState(false)
	const [creating, setCreating] = useState(false)
	const [newProject, setNewProject] = useState({ name: '', description: '' })

	const loadProjects = async () => {
		if (!currentOrganization) return

		try {
			setLoading(true)
			const response = await api.get(
				`/organizations/${currentOrganization.id}/projects`,
			)
			setProjects(response.data.data || [])
		} catch (error) {
			console.error('Error loading projects:', error)
			toast.error('Failed to load projects')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		if (currentOrganization) {
			loadProjects()
		}
	}, [currentOrganization])

	const handleCreateProject = async () => {
		if (!currentOrganization || !newProject.name.trim()) return

		try {
			setCreating(true)
			await api.post(`/organizations/${currentOrganization.id}/projects`, {
				name: newProject.name.trim(),
				description: newProject.description.trim() || undefined,
			})
			toast.success('Project created successfully')
			setCreateDialogOpen(false)
			setNewProject({ name: '', description: '' })
			loadProjects()
		} catch (error) {
			console.error('Error creating project:', error)
			toast.error(getErrorMessage(error, 'Failed to create project'))
		} finally {
			setCreating(false)
		}
	}

	const handleDeleteProject = async (projectId: string, e: React.MouseEvent) => {
		e.preventDefault()
		e.stopPropagation()
		if (!currentOrganization) return
		if (!confirm('Are you sure you want to delete this project?')) return

		try {
			await api.delete(
				`/organizations/${currentOrganization.id}/projects/${projectId}`,
			)
			toast.success('Project deleted')
			loadProjects()
		} catch (error) {
			console.error('Error deleting project:', error)
			toast.error(getErrorMessage(error, 'Failed to delete project'))
		}
	}

	if (!currentOrganization) {
		return (
			<NoOrganization />
		)
	}

	return (
		<div className='space-y-6'>
			<div className='flex items-center justify-between'>
				<div>
					<h1 className='text-3xl font-bold tracking-tight'>Projects</h1>
					<p className='text-muted-foreground'>
						Manage your projects and tasks
					</p>
				</div>
				<Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
					<DialogTrigger
						render={
							<Button>
								<Plus className='mr-2 h-4 w-4' />
								New Project
							</Button>
						}
					/>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Create New Project</DialogTitle>
							<DialogDescription>
								Add a new project to your organization
							</DialogDescription>
						</DialogHeader>
						<div className='space-y-4 py-4'>
							<div className='space-y-2'>
								<Label htmlFor='name'>Project Name</Label>
								<Input
									id='name'
									placeholder='Enter project name'
									value={newProject.name}
									onChange={(e) =>
										setNewProject({ ...newProject, name: e.target.value })
									}
								/>
							</div>
							<div className='space-y-2'>
								<Label htmlFor='description'>Description (optional)</Label>
								<Textarea
									id='description'
									placeholder='Describe your project'
									value={newProject.description}
									onChange={(e) =>
										setNewProject({ ...newProject, description: e.target.value })
									}
								/>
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
								onClick={handleCreateProject}
								disabled={creating || !newProject.name.trim()}
							>
								{creating && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
								Create Project
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className='flex items-center gap-2'>
						<FolderKanban className='h-5 w-5' />
						All Projects ({projects.length})
					</CardTitle>
					<CardDescription>
						Click on a project to view its tasks
					</CardDescription>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className='flex items-center justify-center py-8'>
							<Loader2 className='h-6 w-6 animate-spin text-muted-foreground' />
						</div>
					) : projects.length === 0 ? (
						<div className='text-center py-8'>
							<FolderKanban className='h-12 w-12 mx-auto text-muted-foreground mb-4' />
							<p className='text-muted-foreground'>No projects yet</p>
							<p className='text-sm text-muted-foreground mt-1'>
								Create your first project to get started
							</p>
						</div>
					) : (
						<div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
							{projects.map((project) => {
								const status = statusConfig[project.status]
								const StatusIcon = status.icon
								return (
									<Link
										key={project.id}
										href={`/projects/${project.id}`}
										className='block'
									>
										<Card className='hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full'>
											<CardHeader className='pb-2'>
												<div className='flex items-start justify-between'>
													<CardTitle className='text-lg line-clamp-1'>
														{project.name}
													</CardTitle>
													<Button
														variant='ghost'
														size='icon'
														className='h-8 w-8 -mt-1 -mr-2'
														onClick={(e) => handleDeleteProject(project.id, e)}
													>
														<Trash2 className='h-4 w-4 text-destructive' />
													</Button>
												</div>
												<CardDescription className='line-clamp-2'>
													{project.description || 'No description'}
												</CardDescription>
											</CardHeader>
											<CardContent>
												<div className='flex items-center justify-between'>
													<Badge
														variant='outline'
														className={status.color}
													>
														<StatusIcon className='h-3 w-3 mr-1' />
														{status.label}
													</Badge>
													{project.taskCount !== undefined && (
														<span className='text-sm text-muted-foreground'>
															{project.taskCount} tasks
														</span>
													)}
												</div>
												<p className='text-xs text-muted-foreground mt-2'>
													Created {new Date(project.createdAt).toLocaleDateString()}
												</p>
											</CardContent>
										</Card>
									</Link>
								)
							})}
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	)
}
