import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Length, Matches, MaxLength, ValidateIf, ValidateNested } from 'class-validator';
import { Transform, Type } from 'class-transformer';

// Changed by Mohamed Hesham: ACC-09 - "   " counts as blank.
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

class PreferencesDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5) language?: string;
}
export class UpdateProfileDto {
  // Changed by Mohamed Hesham: ACC-09 - reject blank names.
  @ApiPropertyOptional() @ValidateIf((_, value) => value !== undefined) @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(50) firstName?: string;
  @ApiPropertyOptional() @ValidateIf((_, value) => value !== undefined) @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(50) lastName?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\+?[0-9\s-]{7,20}$/) phone?: string;
  @ApiPropertyOptional({ type: PreferencesDto })
  @IsOptional() @ValidateNested() @Type(() => PreferencesDto) preferences?: PreferencesDto;
}
export class DeactivateAccountDto {
  @ApiProperty() @IsString() password: string; // confirmation before destructive action
}
