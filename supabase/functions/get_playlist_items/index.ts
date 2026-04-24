import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { corsHeaders } from "../shared/cors.ts";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { playlistId } = await req.json();

    if (!playlistId) {
      return new Response(JSON.stringify({ error: 'playlistId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const cacheId = `playlist_${playlistId}`;

    const { data: cacheHit } = await supabaseClient
      .from('youtube_cache')
      .select('data')
      .eq('id', cacheId)
      .maybeSingle();

    if (cacheHit && cacheHit.data) {
      console.log('Playlist cache hit for:', playlistId);
      return new Response(JSON.stringify(cacheHit.data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const YOUTUBE_API_KEY = Deno.env.get('YOUTUBE_API_KEY');
    if (!YOUTUBE_API_KEY) throw new Error('YOUTUBE_API_KEY is not configured.');

    // Fetch playlist metadata (for title)
    const playlistMetaUrl = `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${playlistId}&key=${YOUTUBE_API_KEY}`;
    const metaRes = await fetch(playlistMetaUrl);
    const metaResult = await metaRes.json();
    
    if (!metaRes.ok) throw new Error(metaResult.error?.message || 'Failed to fetch playlist metadata');
    if (!metaResult.items || metaResult.items.length === 0) {
      return new Response(JSON.stringify({ error: 'Playlist not found' }), {
         status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const playlistTitle = metaResult.items[0].snippet.title;

    // Fetch all playlist items (videos)
    // Only fetches top 50 for maxResults to respect quota limits during MVP!
    const playlistItemsUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
    const itemsRes = await fetch(playlistItemsUrl);
    const itemsResult = await itemsRes.json();

    if (!itemsRes.ok) throw new Error(itemsResult.error?.message || 'Failed to fetch playlist items');

    const videos = itemsResult.items
      .filter((item: any) => item.snippet.resourceId.kind === 'youtube#video' && item.snippet.title !== 'Private video' && item.snippet.title !== 'Deleted video')
      .map((item: any) => ({
        videoId: item.snippet.resourceId.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
        duration_seconds: 0
      }));

    if (videos.length > 0) {
      const videoIds = videos.map((v: any) => v.videoId).join(',');
      const durationUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
      const durationRes = await fetch(durationUrl);
      if (durationRes.ok) {
        const durationResult = await durationRes.json();
        const durationMap = new Map();
        (durationResult.items || []).forEach((item: any) => {
          let duration_seconds = 0;
          if (item.contentDetails?.duration) {
            const match = item.contentDetails.duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
            if (match) {
              const hours = parseInt(match[1] || '0', 10);
              const mins = parseInt(match[2] || '0', 10);
              const secs = parseInt(match[3] || '0', 10);
              duration_seconds = hours * 3600 + mins * 60 + secs;
            }
          }
          durationMap.set(item.id, duration_seconds);
        });
        videos.forEach((v: any) => {
          if (durationMap.has(v.videoId)) {
            v.duration_seconds = durationMap.get(v.videoId);
          }
        });
      }
    }

    const finalData = {
      title: playlistTitle,
      videos
    };

    // Store in cache
    await supabaseClient
      .from('youtube_cache')
      .upsert({ id: cacheId, type: 'playlist', data: finalData });

    return new Response(JSON.stringify(finalData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Get Playlist Items Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
