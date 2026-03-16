import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';
import { DataSource } from 'typeorm';
import { Data } from './data.entity';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly dataSource: DataSource,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('/status')
  async getStatus(): Promise<{ status: string }> {
    await this.dataSource.query('SELECT 1');
    return { status: 'Connection OK' };
  }

  @Post('/data')
  async createData(@Body('content') content: string): Promise<Data> {
    const repository = this.dataSource.getRepository(Data);
    const data = repository.create({ content });
    return repository.save(data);
  }

  @Get('/data')
  async listData(): Promise<Data[]> {
    const repository = this.dataSource.getRepository(Data);
    return repository.find({
      order: { createdAt: 'DESC' },
    });
  }
}
