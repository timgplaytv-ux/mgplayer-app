package br.com.xtream.player;

import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.TextView;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.OptIn;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.TrackSelectionParameters;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.datasource.HttpDataSource;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlaybackException;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.audio.AudioSink;
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector;
import androidx.media3.extractor.DefaultExtractorsFactory;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.ui.PlayerView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * MGPLAYTV - Player nativo (ExoPlayer / Media3) em tela cheia.
 * Toca MKV, MP4, HLS, HEVC e áudio Dolby (conforme o aparelho).
 * Controle remoto:
 *  - Ao vivo: ↑/↓ (ou CH+/CH-) troca de canal · OK mostra o nome do canal
 *  - Filmes/Séries: OK mostra os controles · ←/→ volta/avança 10s · ↑/↓ episódio anterior/próximo
 *  - Voltar: sai e retorna para a lista
 */
@OptIn(markerClass = UnstableApi.class)
public class PlayerActivity extends AppCompatActivity {

    private static final String USER_AGENT =
        "IPTVSmartersPro/3.1.5.1 (Linux; Android 12; SM-G998B Build/SP1A.210812.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/96.0.4664.104 Mobile Safari/537.36";
    private static final int ORANGE = Color.parseColor("#FF6B1A");

    /** Lista entregue pelo plugin (em memória, sem limite de tamanho do Intent). */
    static volatile String pendingPayload;
    static final String PREFS = "mgplaytv";
    static final String KEY_UHD_FAILED = "uhd_failed";

    private final List<String> urls = new ArrayList<>();
    private final List<String> titles = new ArrayList<>();
    private final List<String> groups = new ArrayList<>();
    private int index = 0;
    private boolean live = false;
    private long startAt = 0;      // MGPLAYER: continuar de onde parou (ms)

    private ExoPlayer player;
    private TrackSelectionParameters baseParams;
    private int audioRetries = 0;   // tentativas de contornar áudio incompatível (Atmos/TrueHD/DTS)
    private int ioRetries = 0;      // novas tentativas após queda de conexão
    private PlayerView playerView;
    private TextView infoView;
    private TextView errorView;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable hideInfo = () -> { if (infoView != null) infoView.setVisibility(View.GONE); };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemUI();
        readPayload(getIntent());
        if (urls.isEmpty()) { finish(); return; }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        playerView = new PlayerView(this);
        playerView.setKeepScreenOn(true);
        playerView.setShowBuffering(PlayerView.SHOW_BUFFERING_ALWAYS);
        playerView.setControllerAutoShow(false);          // barra de tempo escondida ao começar
        playerView.setControllerShowTimeoutMs(3500);
        playerView.setControllerHideOnTouch(true);
        playerView.setUseController(!live);                // ao vivo: sem contador de tempo
        root.addView(playerView, new FrameLayout.LayoutParams(-1, -1));

        infoView = new TextView(this);
        infoView.setTextColor(Color.WHITE);
        infoView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        infoView.setTypeface(Typeface.DEFAULT_BOLD);
        int p = dp(14);
        infoView.setPadding(p + dp(6), p, p + dp(6), p);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#D90A0A10"));
        bg.setCornerRadius(dp(14));
        bg.setStroke(dp(2), ORANGE);
        infoView.setBackground(bg);
        FrameLayout.LayoutParams ilp = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
        ilp.setMargins(dp(32), dp(28), dp(32), 0);
        root.addView(infoView, ilp);

        errorView = new TextView(this);
        errorView.setTextColor(Color.WHITE);
        errorView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        errorView.setGravity(Gravity.CENTER);
        errorView.setPadding(dp(24), dp(24), dp(24), dp(24));
        errorView.setVisibility(View.GONE);
        root.addView(errorView, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));

        setContentView(root);

        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
            .setUserAgent(USER_AGENT)
            .setAllowCrossProtocolRedirects(true)
            .setConnectTimeoutMs(15000)
            .setReadTimeoutMs(20000);
        DefaultExtractorsFactory extractors = new DefaultExtractorsFactory()
            .setConstantBitrateSeekingEnabled(true);
        DefaultMediaSourceFactory mediaSourceFactory =
            new DefaultMediaSourceFactory(new DefaultDataSource.Factory(this, http), extractors);
        // 4K: usa a melhor faixa mesmo se o aparelho "disser" que passa do limite (muitos aguentam)
        DefaultTrackSelector trackSelector = new DefaultTrackSelector(this);
        trackSelector.setParameters(trackSelector.buildUponParameters()
            .setExceedRendererCapabilitiesIfNecessary(true)
            .setExceedVideoConstraintsIfNecessary(true)
            .setExceedAudioConstraintsIfNecessary(true)
            .setTunnelingEnabled(false)
            .setPreferredAudioLanguage("pt")
            .setPreferredTextLanguage("pt"));
        DefaultRenderersFactory renderers = new DefaultRenderersFactory(this)
            .setEnableDecoderFallback(true)
            .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER);

        player = new ExoPlayer.Builder(this, renderers)
            .setMediaSourceFactory(mediaSourceFactory)
            .setTrackSelector(trackSelector)
            .build();
        baseParams = player.getTrackSelectionParameters();
        player.addListener(new Player.Listener() {
            @Override
            public void onPlaybackStateChanged(int state) {
                if (state == Player.STATE_READY) {
                    ioRetries = 0;
                    if (audioRetries < 2) errorView.setVisibility(View.GONE); // mantém o aviso "sem som" visível
                }
                if (state == Player.STATE_ENDED && !live && index < urls.size() - 1) {
                    playIndex(index + 1); // próximo episódio automaticamente
                }
            }

            @Override
            public void onPlayerError(PlaybackException error) {
                handleError(error);
            }
        });
        playerView.setPlayer(player);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (!live && playerView.isControllerFullyVisible()) {
                    playerView.hideController();
                    return;
                }
                finishWithResult();
            }
        });

        playIndex(index);
    }

    private void readPayload(Intent intent) {
        try {
            String raw = pendingPayload;
            if (raw == null) raw = intent.getStringExtra("payload");
            if (raw == null) { finish(); return; }
            JSONObject o = new JSONObject(raw);
            live = o.optBoolean("live", false);
            index = o.optInt("index", 0);
            startAt = o.optLong("startAt", 0);
            JSONArray items = o.getJSONArray("items");
            for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.getJSONObject(i);
                urls.add(it.optString("url"));
                titles.add(it.optString("title"));
                groups.add(it.optString("group"));
            }
        } catch (Exception e) {
            finish();
        }
        if (index < 0 || index >= urls.size()) index = 0;
    }

    private void playIndex(int i) {
        if (player == null || urls.isEmpty()) return;
        if (i < 0) i = urls.size() - 1;
        if (i >= urls.size()) i = 0;
        index = i;
        errorView.setVisibility(View.GONE);
        audioRetries = 0;
        ioRetries = 0;
        player.setTrackSelectionParameters(baseParams);
        String url = urls.get(i);
        MediaItem.Builder mb = new MediaItem.Builder().setUri(Uri.parse(url));
        if (url.contains(".m3u8")) mb.setMimeType(MimeTypes.APPLICATION_M3U8);
        if (!live && startAt > 0) { player.setMediaItem(mb.build(), startAt); startAt = 0; }
        else player.setMediaItem(mb.build());
        player.prepare();
        player.setPlayWhenReady(true);
        showInfo();
    }

    // ---------------------------------------------------------------
    // Erros: tenta contornar sozinho e, se não der, explica o motivo
    // ---------------------------------------------------------------
    private Format failingFormat(PlaybackException error) {
        if (error instanceof ExoPlaybackException) {
            ExoPlaybackException e = (ExoPlaybackException) error;
            if (e.type == ExoPlaybackException.TYPE_RENDERER) return e.rendererFormat;
        }
        return null;
    }

    private static boolean hasCause(Throwable t, Class<?> type) {
        for (int i = 0; t != null && i < 10; i++, t = t.getCause()) if (type.isInstance(t)) return true;
        return false;
    }

    private static int httpCode(Throwable t) {
        for (int i = 0; t != null && i < 10; i++, t = t.getCause())
            if (t instanceof HttpDataSource.InvalidResponseCodeException)
                return ((HttpDataSource.InvalidResponseCodeException) t).responseCode;
        return 0;
    }

    private void retryKeepingPosition() {
        long pos = live ? C.TIME_UNSET : player.getCurrentPosition();
        player.prepare();
        if (pos != C.TIME_UNSET && pos > 0) player.seekTo(pos);
        player.setPlayWhenReady(true);
    }

    private void handleError(PlaybackException error) {
        Format f = failingFormat(error);
        String mime = f != null && f.sampleMimeType != null ? f.sampleMimeType : "";
        boolean audioProblem = mime.startsWith("audio/") || hasCause(error, AudioSink.InitializationException.class)
            || hasCause(error, AudioSink.WriteException.class) || hasCause(error, AudioSink.ConfigurationException.class);

        // 1) Áudio incompatível (comum em 4K: Atmos/TrueHD/DTS): tenta outra faixa de áudio comum
        if (audioProblem && audioRetries == 0) {
            audioRetries = 1;
            player.setTrackSelectionParameters(baseParams.buildUpon()
                .setPreferredAudioMimeTypes(MimeTypes.AUDIO_AC3, MimeTypes.AUDIO_AAC, MimeTypes.AUDIO_E_AC3, MimeTypes.AUDIO_MPEG)
                .build());
            retryKeepingPosition();
            return;
        }
        // 2) Ainda falhou no áudio: mostra o vídeo sem som (melhor que não abrir) e avisa
        if (audioProblem && audioRetries == 1) {
            audioRetries = 2;
            player.setTrackSelectionParameters(baseParams.buildUpon()
                .setTrackTypeDisabled(C.TRACK_TYPE_AUDIO, true).build());
            retryKeepingPosition();
            showNotice("O áudio deste vídeo (" + niceCodec(mime) + ") não é compatível com este aparelho.\nReproduzindo sem som.");
            return;
        }
        // 3) Queda de conexão: tenta de novo até 2 vezes
        int code = error.errorCode;
        boolean network = code == PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED
            || code == PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_TIMEOUT
            || code == PlaybackException.ERROR_CODE_IO_UNSPECIFIED
            || code == PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW;
        if (network && ioRetries < 2) {
            ioRetries++;
            if (code == PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW) player.seekToDefaultPosition();
            retryKeepingPosition();
            return;
        }

        String msg;
        int http = httpCode(error);
        if (http > 0) {
            msg = "O servidor recusou este " + (live ? "canal" : "vídeo") + " (código " + http + ").";
        } else if (network) {
            msg = "Falha de conexão com o servidor.\nVerifique a internet e tente de novo.";
        } else if (mime.startsWith("video/") || code == PlaybackException.ERROR_CODE_DECODER_INIT_FAILED
            || code == PlaybackException.ERROR_CODE_DECODING_FORMAT_EXCEEDS_CAPABILITIES
            || code == PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED
            || code == PlaybackException.ERROR_CODE_DECODER_QUERY_FAILED) {
            boolean uhd = f != null && (f.height >= 2000 || f.width >= 3800);
            String res = f != null && f.height > 0 ? (uhd ? " em 4K" : " em " + f.height + "p") : "";
            msg = "Este aparelho não consegue reproduzir o vídeo" + res + " (" + niceCodec(mime) + ").\n"
                + "Se houver, escolha a versão FHD/HD do mesmo título.";
            if (uhd) {
                // Aprende: este aparelho não aguenta 4K → o app passa a ocultar o conteúdo 4K
                getSharedPreferences(PREFS, MODE_PRIVATE).edit().putBoolean(KEY_UHD_FAILED, true).apply();
                msg += "\nO conteúdo 4K será ocultado neste aparelho (dá para reativar em Minha conta).";
            }
        } else if (code == PlaybackException.ERROR_CODE_PARSING_CONTAINER_MALFORMED
            || code == PlaybackException.ERROR_CODE_PARSING_CONTAINER_UNSUPPORTED) {
            msg = "O arquivo deste vídeo está com formato inválido no servidor.";
        } else {
            msg = live ? "Este canal não está disponível agora." : "Não foi possível reproduzir este conteúdo.";
        }
        String hint = live ? "Use ↑ ↓ para trocar de canal." : "Aperte Voltar para escolher outro.";
        String detail = error.getErrorCodeName() + (f != null ? " · " + describe(f) : "");
        errorView.setText(msg + "\n" + hint + "\n\n" + detail);
        errorView.setVisibility(View.VISIBLE);
    }

    private static String niceCodec(String mime) {
        if (mime == null || mime.isEmpty()) return "formato desconhecido";
        switch (mime) {
            case MimeTypes.VIDEO_H265: return "HEVC/H.265";
            case MimeTypes.VIDEO_DOLBY_VISION: return "Dolby Vision";
            case MimeTypes.VIDEO_H264: return "H.264";
            case MimeTypes.VIDEO_AV1: return "AV1";
            case MimeTypes.VIDEO_VP9: return "VP9";
            case MimeTypes.AUDIO_TRUEHD: return "Dolby TrueHD";
            case MimeTypes.AUDIO_E_AC3_JOC: return "Dolby Atmos";
            case MimeTypes.AUDIO_E_AC3: return "Dolby Digital Plus";
            case MimeTypes.AUDIO_AC3: return "Dolby Digital";
            case MimeTypes.AUDIO_DTS: case MimeTypes.AUDIO_DTS_HD: case MimeTypes.AUDIO_DTS_EXPRESS: return "DTS";
            default: return mime;
        }
    }

    private static String describe(Format f) {
        StringBuilder b = new StringBuilder(niceCodec(f.sampleMimeType));
        if (f.codecs != null) b.append(" ").append(f.codecs);
        if (f.width > 0 && f.height > 0) b.append(" ").append(f.width).append("x").append(f.height);
        if (f.channelCount > 0) b.append(" ").append(f.channelCount).append("ch");
        return b.toString();
    }

    private final Runnable hideNotice = () -> { if (errorView != null) errorView.setVisibility(View.GONE); };

    private void showNotice(String text) {
        errorView.setText(text);
        errorView.setVisibility(View.VISIBLE);
        handler.removeCallbacks(hideNotice);
        handler.postDelayed(hideNotice, 6000);
    }

    private void showInfo() {
        String t = titles.get(index);
        String g = groups.get(index);
        infoView.setText(live ? (t + (g.isEmpty() ? "" : "\n" + g)) : t);
        infoView.setVisibility(View.VISIBLE);
        handler.removeCallbacks(hideInfo);
        handler.postDelayed(hideInfo, 4000);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (player != null && event.getAction() == KeyEvent.ACTION_DOWN) {
            int k = event.getKeyCode();
            boolean controllerVisible = !live && playerView.isControllerFullyVisible();
            if (live) {
                if (k == KeyEvent.KEYCODE_DPAD_UP || k == KeyEvent.KEYCODE_CHANNEL_UP) { playIndex(index - 1); return true; }
                if (k == KeyEvent.KEYCODE_DPAD_DOWN || k == KeyEvent.KEYCODE_CHANNEL_DOWN) { playIndex(index + 1); return true; }
                if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER || k == KeyEvent.KEYCODE_DPAD_LEFT || k == KeyEvent.KEYCODE_DPAD_RIGHT) { showInfo(); return true; }
            } else if (!controllerVisible) {
                if (k == KeyEvent.KEYCODE_DPAD_RIGHT || k == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD) { player.seekTo(player.getCurrentPosition() + 10000); playerView.showController(); return true; }
                if (k == KeyEvent.KEYCODE_DPAD_LEFT || k == KeyEvent.KEYCODE_MEDIA_REWIND) { player.seekTo(Math.max(0, player.getCurrentPosition() - 10000)); playerView.showController(); return true; }
                if ((k == KeyEvent.KEYCODE_DPAD_DOWN || k == KeyEvent.KEYCODE_CHANNEL_DOWN) && urls.size() > 1) { playIndex(index + 1); return true; }
                if ((k == KeyEvent.KEYCODE_DPAD_UP || k == KeyEvent.KEYCODE_CHANNEL_UP) && urls.size() > 1) { playIndex(index - 1); return true; }
                if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER) { playerView.showController(); return true; }
            }
            if (k == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || k == KeyEvent.KEYCODE_SPACE) {
                player.setPlayWhenReady(!player.getPlayWhenReady());
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private void finishWithResult() {
        Intent data = new Intent();
        data.putExtra("index", index);
        if (player != null && !live) {
            long dur = player.getDuration();
            data.putExtra("position", player.getCurrentPosition());
            data.putExtra("duration", dur == C.TIME_UNSET ? -1L : dur);
        }
        setResult(RESULT_OK, data);
        // Fire TV: o Fire Stick tem poucos decodificadores de video (muitas vezes so um).
        // Libera o ExoPlayer antes de fechar, para o preview da lista nao travar.
        releasePlayer();
        finish();
    }

    private void releasePlayer() {
        handler.removeCallbacksAndMessages(null);
        ExoPlayer p = player;
        if (p != null) {
            player = null;
            try {
                p.stop();
                p.clearVideoSurface();
            } catch (Exception ignored) {
            }
            if (playerView != null) playerView.setPlayer(null);
            p.release();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (isFinishing()) { releasePlayer(); return; }
        if (player != null) player.setPlayWhenReady(false);
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemUI();
        if (player != null) player.setPlayWhenReady(true);
    }

    @Override
    protected void onDestroy() {
        releasePlayer();
        super.onDestroy();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private void hideSystemUI() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
