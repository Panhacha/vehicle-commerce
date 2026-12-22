package http

import (
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// EventBroker distributes lightweight real-time invalidation events over SSE.
type EventBroker struct {
	mu      sync.RWMutex
	clients map[chan string]struct{}
}

func NewEventBroker() *EventBroker {
	return &EventBroker{
		clients: make(map[chan string]struct{}),
	}
}

func (b *EventBroker) Subscribe() chan string {
	ch := make(chan string, 16)
	b.mu.Lock()
	b.clients[ch] = struct{}{}
	b.mu.Unlock()
	return ch
}

func (b *EventBroker) Unsubscribe(ch chan string) {
	b.mu.Lock()
	delete(b.clients, ch)
	close(ch)
	b.mu.Unlock()
}

func (b *EventBroker) Broadcast(topic string) {
	if b == nil {
		return
	}
	b.mu.RLock()
	for ch := range b.clients {
		select {
		case ch <- topic:
		default:
			// Drop slow client event rather than blocking API requests.
		}
	}
	b.mu.RUnlock()
}

// StreamEvents serves Server-Sent Events (GET /api/v1/events).
func (h *Handler) StreamEvents(c *gin.Context) {
	w := c.Writer
	flusher, ok := w.(http.Flusher)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Streaming unsupported"})
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache, no-transform")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")

	ch := h.broker.Subscribe()
	defer h.broker.Unsubscribe(ch)

	// Send initial connected heartbeat so clients know the stream is live.
	_, _ = fmt.Fprintf(w, "event: connected\ndata: ok\n\n")
	flusher.Flush()

	heartbeat := time.NewTicker(25 * time.Second)
	defer heartbeat.Stop()

	ctx := c.Request.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case topic, open := <-ch:
			if !open {
				return
			}
			_, _ = fmt.Fprintf(w, "event: update\ndata: %s\n\n", topic)
			flusher.Flush()
		case <-heartbeat.C:
			_, _ = fmt.Fprintf(w, ": ping\n\n")
			flusher.Flush()
		}
	}
}

