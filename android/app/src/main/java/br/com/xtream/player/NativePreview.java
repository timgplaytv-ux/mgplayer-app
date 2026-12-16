package br.com.xtream.player;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.view.SurfaceView;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;

/**
 * Preview da lista de canais tocado pelo ExoPlayer, numa SurfaceView posta por cima
 * da caixa de preview da WebView.
 *
 * Motivo: no Fire Stick (Fire OS) o video HTML5 dentro da WebView toca o som mas
 * nao mostra a imagem. A tela cheia ja usa o ExoPlayer e funciona, entao o preview
 * passa a usar o mesmo caminho nesses aparelhos.
 *
 * Todos os metodos devem ser chamados na thread principal.
 */
final class NativePreview {
    interface Listener {
        void onState(String state, String detail);
    }

    private static final String USER_AGENT = "IPTVSmartersPro/3.1.5.1 (Linux; Android 12; SM-G998B Build/SP1A.210812.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/96.0.4664.104 Mobile Safari/537.36";

    private final Activity activity;
    private final WebView webView;
    private final Listener listener;
    private ExoPlayer player;
    private SurfaceView surface;
    private String url;
    private int ioRetries = 0;

    NativePreview(Activity activity, WebView webView, Listener listener) {
        this.activity = activity;
        this.webView = webView;
        this.listener = listener;
    }

    /** Fire TV (Amazon). Outros Android seguem com o preview da WebView, que funciona. */
    static boolean isFireTv() {
        return "Amazon".equalsIgnoreCase(Build.MANUFACTURER) || (Build.MODEL != null && Build.MODEL.startsWith("AFT"));
    }

    /** x, y, w, h em pixels CSS; viewportWidth = window.innerWidth da pagina. */
    void play(String newUrl, double x, double y, double w, double h, double viewportWidth) {
        ensureSurface();
        place(x, y, w, h, viewportWidth);
        if (player == null) createPlayer();
        if (newUrl.equals(url) && player.getPlaybackState() != Player.STATE_IDLE) return;
        url = newUrl;
        ioRetries = 0;
        surface.setVisibility(View.VISIBLE);
        MediaItem.Builder item = new MediaItem.Builder().setUri(Uri.parse(newUrl));
        if (newUrl.contains(".m3u8")) item.setMimeType(MimeTypes.APPLICATION_M3U8);
        player.setMediaItem(item.build());
        player.prepare();
        player.setPlayWhenReady(true);
        listener.onState("loading", "");
    }

    void setVisible(boolean visible) {
        if (surface == null || player == null) return;
        // GONE: o video some de vez quando um menu/teclado da
        // pagina fica por cima da caixa do preview. O ExoPlayer reconecta sozinho
        // a superficie quando ela volta.
        if (player.getPlayerError() == null) surface.setVisibility(visible ? View.VISIBLE : View.GONE);
        player.setVolume(visible ? 1f : 0f);
    }

    /** Para e libera tudo (decodificador incluso), para a tela cheia poder usa-lo. */
    void stop() {
        url = null;
        if (player != null) {
            ExoPlayer p = player;
            player = null;
            try {
                p.stop();
                p.clearVideoSurface();
            } catch (Exception ignored) {
            }
            p.release();
        }
        if (surface != null) {
            ViewGroup parent = (ViewGroup) surface.getParent();
            if (parent != null) parent.removeView(surface);
            surface = null;
        }
    }

    private void ensureSurface() {
        if (surface != null) return;
        surface = new SurfaceView(activity);
        surface.setZOrderMediaOverlay(true);
        surface.setBackgroundColor(Color.TRANSPARENT);
        surface.setFocusable(false);
        ViewGroup content = activity.findViewById(android.R.id.content);
        content.addView(surface, new FrameLayout.LayoutParams(1, 1));
    }

    private void place(double x, double y, double w, double h, double viewportWidth) {
        ViewGroup content = activity.findViewById(android.R.id.content);
        int[] wv = new int[2];
        int[] root = new int[2];
        webView.getLocationInWindow(wv);
        content.getLocationInWindow(root);
        double scale = viewportWidth > 0 ? webView.getWidth() / viewportWidth : 1.0;
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                Math.max(1, (int) Math.round(w * scale)),
                Math.max(1, (int) Math.round(h * scale)));
        lp.leftMargin = wv[0] - root[0] + (int) Math.round(x * scale);
        lp.topMargin = wv[1] - root[1] + (int) Math.round(y * scale);
        surface.setLayoutParams(lp);
    }

    private void createPlayer() {
        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
                .setUserAgent(USER_AGENT)
                .setAllowCrossProtocolRedirects(true)
                .setConnectTimeoutMs(15000)
                .setReadTimeoutMs(20000);
        DefaultMediaSourceFactory sources = new DefaultMediaSourceFactory(new DefaultDataSource.Factory(activity, http));
        // Buffer pequeno: e so um preview e o Fire Stick tem pouca memoria.
        DefaultLoadControl load = new DefaultLoadControl.Builder()
                .setBufferDurationsMs(5000, 15000, 1500, 3000)
                .build();
        player = new ExoPlayer.Builder(activity, new DefaultRenderersFactory(activity).setEnableDecoderFallback(true))
                .setMediaSourceFactory(sources)
                .setLoadControl(load)
                .build();
        player.setVideoSurfaceView(surface);
        player.addListener(new Player.Listener() {
            @Override
            public void onRenderedFirstFrame() {
                listener.onState("playing", "");
            }

            @Override
            public void onPlaybackStateChanged(int state) {
                if (state == Player.STATE_BUFFERING) listener.onState("buffering", "");
                if (state == Player.STATE_READY) {
                    ioRetries = 0;
                    listener.onState("playing", "");
                }
            }

            @Override
            public void onPlayerError(@NonNull PlaybackException e) {
                if (player == null) return;
                if (ioRetries < 2) {
                    ioRetries++;
                    if (e.errorCode == PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW) player.seekToDefaultPosition();
                    player.prepare();
                    player.setPlayWhenReady(true);
                    return;
                }
                if (surface != null) surface.setVisibility(View.GONE);
                listener.onState("error", e.getErrorCodeName());
            }
        });
    }
}
