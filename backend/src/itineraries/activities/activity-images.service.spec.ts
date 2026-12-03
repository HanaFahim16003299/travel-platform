// Added by Mohamed Hesham: ITN-12, GEN-08
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { deleteStoredImage } from '../../uploads/stored-image.js';

vi.mock('../../uploads/stored-image.js', () => ({ deleteStoredImage: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../shared/itinerary-store.service.js', () => ({ ItineraryStore: class {} }));
const { ActivityImagesService } = await import('./activity-images.service.js');
const { deleteUnreferencedImages } = await import('./activity-image-files.js');

const user = { id: 'u1' } as never;
const FILE = { filename: 'abc.jpg' } as Express.Multer.File;
const URL = '/uploads/abc.jpg';
const lean = (value: unknown) => ({ lean: vi.fn().mockResolvedValue(value) });

function setup(updated: unknown, stillUsed = false) {
  const model = { findOneAndUpdate: vi.fn(() => lean(updated)), exists: vi.fn().mockResolvedValue(stillUsed) };
  const access = { loadEntry: vi.fn().mockResolvedValue({ images: [URL] }) };
  const uploads = { publicUrl: (name: string) => `/uploads/${name}` };
  const service = new ActivityImagesService(model as never, access as never, uploads as never);
  return { model, access, service };
}

beforeEach(() => vi.mocked(deleteStoredImage).mockClear());

describe('ActivityImagesService (ITN-12)', () => {
  it('adds an image while one of the 5 slots is free', async () => {
    const { service, model } = setup({ images: [URL] });
    await service.add(user, 'a1', FILE);
    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: 'a1', 'images.4': { $exists: false } },
      { $push: { images: URL } },
      { new: true },
    );
    expect(deleteStoredImage).not.toHaveBeenCalled();
  });

  it('rejects a sixth image and removes the uploaded file', async () => {
    await expect(setup(null).service.add(user, 'a1', FILE)).rejects.toThrow(BadRequestException);
    expect(deleteStoredImage).toHaveBeenCalledWith('abc.jpg');
  });

  it("removes the uploaded file when the activity is not mine", async () => {
    const { service, access, model } = setup(null);
    access.loadEntry.mockRejectedValue(new ForbiddenException());
    await expect(service.add(user, 'a1', FILE)).rejects.toThrow(ForbiddenException);
    expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    expect(deleteStoredImage).toHaveBeenCalledWith('abc.jpg');
  });

  it('requires a file', async () => {
    await expect(setup(null).service.add(user, 'a1', undefined)).rejects.toThrow(BadRequestException);
  });

  it('removes an image and its file', async () => {
    await setup({ images: [] }).service.remove(user, 'a1', 'abc.jpg');
    expect(deleteStoredImage).toHaveBeenCalledWith('abc.jpg');
  });

  it('404 for an image that is not on the activity, and never touches the file', async () => {
    await expect(setup({}).service.remove(user, 'a1', 'other.jpg')).rejects.toThrow(NotFoundException);
    expect(deleteStoredImage).not.toHaveBeenCalled();
  });

  it('keeps a file that a clone still shows', async () => {
    await deleteUnreferencedImages(setup(null, true).model as never, [URL]);
    expect(deleteStoredImage).not.toHaveBeenCalled();
  });
});
