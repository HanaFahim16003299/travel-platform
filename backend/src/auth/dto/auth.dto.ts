import { ApiProperty } from '@nestjs/swagger';
import { Equals, IsBoolean, IsEmail, IsString, Matches, MaxLength } from 'class-validator';
import { PASSWORD_MESSAGE, PASSWORD_REGEX } from '../../common/password.js';

export class RegisterDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE }) password: string;
  @ApiProperty() @IsString() @MaxLength(50) firstName: string;
  @ApiProperty() @IsString() @MaxLength(50) lastName: string;
  // Changed by Mohamed Hesham: ACC-01 - mandatory terms/privacy consent.
  @ApiProperty({ description: 'Must be true: acceptance of the terms and privacy policy' })
  @IsBoolean()
  @Equals(true, { message: 'You must accept the terms and privacy policy to register' })
  acceptTerms: boolean;
}
export class LoginDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() password: string;
}
export class ChangePasswordDto {
  @ApiProperty() @IsString() currentPassword: string;
  @ApiProperty() @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE }) newPassword: string;
}
