'use client'

import * as React from 'react'

import { useTranslations } from 'next-intl'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Mail, Calendar, FileText, Trash2 } from 'lucide-react'
import type { Member } from '@/types/member'
import { getMemberDisplayName, getMemberInitials } from '@/types/member'
import { formatRole, getRoleIcon, getRoleColors } from '@/lib/constants/roles'

interface MemberDetailDialogProps {
  member: Member | null
  open: boolean
  onClose: () => void
  onRemove?: (memberId: string) => void
  canRemove?: boolean
}

export function MemberDetailDialog({
  member,
  open,
  onClose,
  onRemove,
  canRemove = false,
}: MemberDetailDialogProps) {
  const t = useTranslations('team')

  if (!member) return null

  const displayName = getMemberDisplayName(member)
  const initials = getMemberInitials(member)
  const roleIcon = React.createElement(getRoleIcon(member.role), { className: 'h-3 w-3 mr-1' })
  const roleColors = getRoleColors(member.role)

  const joinedDate = new Date(member.createdAt).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  const handleRemove = () => {
    if (onRemove && confirm(t('actions.confirmRemove'))) {
      onRemove(member.id)
      onClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <div className="flex flex-col items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={member.userAvatarUrl || undefined} />
              <AvatarFallback className="text-xl">{initials}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <DialogTitle className="text-xl">{displayName}</DialogTitle>
              <Badge variant="outline" className={roleColors}>
                {roleIcon}
                {formatRole(member.role)}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <Separator />

        <div className="space-y-4 py-2">
          {/* Email */}
          {member.userEmail && (
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">{t('memberDetail.email')}</p>
                <p className="font-medium">{member.userEmail}</p>
              </div>
            </div>
          )}

          {/* Joined Date */}
          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">{t('memberDetail.memberSince')}</p>
              <p className="font-medium">{joinedDate}</p>
            </div>
          </div>

          {/* Bio */}
          {member.userBio && (
            <div className="flex items-start gap-3">
              <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm text-muted-foreground">{t('memberDetail.bio')}</p>
                <p className="text-sm">{member.userBio}</p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        {canRemove && member.role !== 'owner' && (
          <>
            <Separator />
            <div className="flex justify-end pt-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={handleRemove}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {t('memberDetail.removeFromTeam')}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
