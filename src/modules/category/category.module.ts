import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { CategoryService } from './category.service';
import { CategoryController } from './category.controller';

@Module({
  imports: [MulterModule.register()],
  controllers: [CategoryController],
  providers: [CategoryService],
  exports: [CategoryService],
})
export class CategoryModule {}