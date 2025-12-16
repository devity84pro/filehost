
import { DownloadView } from '@/components/DownloadView';
import { FileMetadata } from '@/types';
import { Metadata } from 'next';
import { connectToDB, FileModel } from '@/lib/db-direct';

// IMPORTANT: This now runs efficiently using Direct DB access.
// No more "fetch to localhost" loopback lag.

async function getFile(id: string): Promise<FileMetadata | null> {
    try {
        await connectToDB();
        // FIX: Cast to 'any' to stop TypeScript from thinking this is an Array.
        const file = await FileModel.findOne({ shortId: id }).lean() as any;
        
        if (!file) return null;

        // Transform Mongoose doc to plain object and map _id
        return {
            id: file.shortId as string,
            name: file.originalName as string,
            size: file.size as number,
            downloads: file.downloads as number,
            uploadedAt: (file.uploadedAt as Date).toISOString(),
            expiresAt: file.expiresAt ? (file.expiresAt as Date).toISOString() : '',
            mimeType: file.mimeType as string,
            url: '', // Not needed for SSR metadata
            embed: file.embed ? {
                title: file.embed.title,
                description: file.embed.description,
                color: file.embed.color
            } : undefined
        };
    } catch (e) {
        console.error("DB Error:", e);
        return null;
    }
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
    const file = await getFile(params.id);
    
    if (!file) {
        return { title: 'File Not Found | Voltzy' };
    }

    // Embed Spoofing Logic
    if (file.embed && (file.embed.title || file.embed.description)) {
        return {
            title: file.embed.title || file.name,
            description: file.embed.description || `Size: ${file.size} bytes`,
            openGraph: {
                title: file.embed.title || file.name,
                description: file.embed.description,
            },
            themeColor: file.embed.color || '#3b82f6'
        };
    }

    // Default Behavior (Rootz Style)
    return {
        title: file.name,
        description: `Download ${file.name} hosted on Voltzy. Secure, high-speed file hosting.`,
        openGraph: {
            title: file.name,
            description: `Download ${file.name} • ${file.mimeType}`,
        },
        themeColor: '#3b82f6'
    };
}

export default async function DownloadPage({ params }: { params: { id: string } }) {
  // We pass the ID and basic skeleton data. 
  // The client component will hydrate the full interactive view.
  const initialFile: FileMetadata = {
    id: params.id,
    name: 'Loading...',
    size: 0,
    downloads: 0,
    uploadedAt: new Date().toISOString(),
    expiresAt: new Date().toISOString(),
    mimeType: 'application/octet-stream',
    url: ''
  };

  return <DownloadView file={initialFile} />;
}
