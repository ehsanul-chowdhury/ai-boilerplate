import { IsBoolean, IsIn, IsString, Length, Matches } from 'class-validator';

export class UpdatePreferenceDto {
  @IsString()
  @Length(1, 64)
  @Matches(/^[a-z0-9_-]+$/, {
    message: 'notificationType must be a lowercase identifier',
  })
  notificationType!: string;

  @IsIn(['in-app', 'email'])
  channel!: 'in-app' | 'email';

  @IsBoolean()
  enabled!: boolean;
}
