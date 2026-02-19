import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  /** Accepts email or phone number */
  @IsString()
  @IsNotEmpty()
  emailOrPhone!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}
