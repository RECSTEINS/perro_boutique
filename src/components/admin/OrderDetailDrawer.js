import { useEffect, useState } from "react";
import { Box, Flex, Heading, Text, Stack, HStack, Spinner, Button, Circle, Image } from "@chakra-ui/react";
import { FiX, FiArrowLeft, FiCheck, FiTruck } from "react-icons/fi";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";
import { formatPrice, formatDate } from "../../utils/format";

function parseAddress(raw) {
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

const METODO_LABEL = {
    oxxo: 'OXXO',
    transferencia: 'Transferencia',
    contra_entrega: 'Contra entrega'
};

function metodoLabel(pm) {
    if (!pm) return 'Tarjeta';
    return METODO_LABEL[pm] || pm;
}

const ESTADO_CONFIG = {
    pendiente_pago: { label: 'Pendiente de pago', palette: 'yellow' },
    pago_fallido: { label: 'Pago fallido', palette: 'red' },
    pagado: { label: 'Pagado', palette: 'teal' },
    enviado: { label: 'Enviado', palette: 'purple' },
    entregado: { label: 'Entregado', palette: 'green' },
    cancelado: { label: 'Cancelado', palette: 'red' }
};

function EstadoBadge({ status }) {
    const cfg = ESTADO_CONFIG[status] || { label: status, palette: 'gray' };
    return (
        <Box
            as="span"
            display="inline-block"
            bg={`${cfg.palette}.100`}
            color={`${cfg.palette}.700`}
            borderRadius="md"
            px={2.5}
            py={1}
            fontSize="xs"
            fontWeight="600"
        >
            {cfg.label}
        </Box>
    );
}

function OrderDetailDrawer({orderId, onClose, onBack, soloLectura = false, onMarcadoPagado, onGuiaGenerada}){
    const [order, setOrder] = useState(null);
    const [loadingOrder, setLoadingOrder] = useState(true);
    const [orderError, setOrderError] = useState(null);

    const [items, setItems] = useState([]);
    const [loadingItems, setLoadingItems] = useState(true);
    const [itemsError, setItemsError] = useState(null);

    const [confirmando, setConfirmando] = useState(false);
    const [marcando, setMarcando] = useState(false);
    const [confirmandoGuia, setConfirmandoGuia] = useState(false);
    const [generandoGuia, setGenerandoGuia] = useState(false);

    useEffect(() => {
        let mounted = true;
    
        async function cargarOrden() {
            setLoadingOrder(true);
            setOrderError(null);
    
            const { data, error } = await supabase.from('orders')
                .select('id, email, phone, status, payment_method, subtotal_cents, shipping_cents, total_cents, shipping_address, shipping_carrier, shipping_service, tracking_number, created_at')
                .eq('id', orderId).single();
    
            if (!mounted) return;
    
            if (error) {
                setOrderError(error.message);
                setOrder(null);
            } else {
                setOrder(data);
            }
            setLoadingOrder(false);
        }
    
        cargarOrden();
        return () => { mounted = false; };
    }, [orderId]);

    useEffect(() => {
        let mounted = true;
        
        async function cargarItems() {
            setLoadingItems(true);
            setItemsError(null);
        
            const { data, error } = await supabase.from('order_items')
                .select(`
                    product_name,
                    size,
                    price_cents,
                    quantity,
                    product_variants: variant_id(
                        products: product_id(
                            image_urls
                        )
                    )
                `).eq('order_id', orderId);

                if (!mounted) return;

                if (error) {
                    setItemsError(error.message);
                    setItems([]);
                } else {
                    setItems(data || []);
                }
                setLoadingItems(false);
            }

            cargarItems();
            return () => { mounted = false; };
    }, [orderId]);

    useEffect(() => {
        setConfirmando(false);
        setConfirmandoGuia(false);
    }, [orderId]);

    const addr = parseAddress(order?.shipping_address);
    const nombre = addr?.fullName || '—';
    const esPendiente = order?.status === 'pendiente_pago';
    const puedeGenerarGuia = order?.status === 'pagado'
        && order?.payment_method !== 'contra_entrega'
        && !order?.tracking_number;

    async function handleMarcarPagado() {
        setMarcando(true);
        const { data, error } = await supabase.functions.invoke(
            'marcar-orden-pagada',
            { body: { orderId: order.id } }
        );

        setMarcando(false);

        if (error) {
            let mensaje = 'No se pudo marcar el pedido como pagado.';
            try {
                const ctx = await error.context?.json?.();
                if (ctx?.error) mensaje = ctx.error;
            } catch {
                    // sin cuerpo de error parseable
            }
            toast.error(mensaje);
            return;
        }

        if (!data?.ok) {
            toast.error('La orden no se pudo marcar como pagada.');
            return;
        }

        toast.success('Pedido marcado como pagado. Stock descontado.');
        setConfirmando(false);
        setOrder((prev) => prev ? { ...prev, status: 'pagado' } : prev);
        onMarcadoPagado?.(order.id);
    }

    async function handleGenerarGuia() {
        setGenerandoGuia(true);
        const { data, error } = await supabase.functions.invoke(
            'crear-guia-envio',
            { body: { orderId: order.id } }
        );

        setGenerandoGuia(false);

        if (error) {
            let mensaje = 'No se pudo generar la guía.';
            try {
                const ctx = await error.context?.json?.();
                if (ctx?.error) mensaje = ctx.error;
            } catch {
                console.error('Ocurrió un error al parsear la respuesta de error');
            }
            toast.error(mensaje);
            return;
        }
        if (!data?.ok) {
            toast.error('La guía no se pudo generar.');
            return;
        }
    
        toast.success(`Guía generada. Rastreo: ${data.trackingNumber}`);
        setConfirmandoGuia(false);
        setOrder((prev) => prev ? { ...prev, status: 'enviado', tracking_number: data.trackingNumber } : prev);
        onGuiaGenerada?.(order.id, data.trackingNumber);
    }

    const mostrarAcciones = !soloLectura && order && (esPendiente || puedeGenerarGuia);

    return(
        <>
            <Box
                position="fixed"
                inset={0}
                bg="blackAlpha.600"
                zIndex={100}
                onClick={onClose}
            />

            <Flex
                direction="column"
                position="fixed"
                top={0}
                right={0}
                h="100vh"
                w={{ base: '100vw', sm: '440px' }}
                bg="white"
                zIndex={101}
                boxShadow="-8px 0 40px rgba(107, 46, 171, 0.18)"
            >
                <Flex
                    align="center"
                    justify="space-between"
                    px={5}
                    py={4}
                    borderBottom="1px solid"
                    borderColor="brand.purpleLight"
                    flexShrink={0}
                >
                    <HStack gap={2} minW={0}>
                        {onBack && (
                            <Circle
                                size="32px"
                                bg="brand.purpleLight"
                                color="brand.purple"
                                cursor="pointer"
                                flexShrink={0}
                                _hover={{ bg: 'brand.mintLight' }}
                                onClick={onBack}
                            >
                                <Box as={FiArrowLeft} boxSize="18px" />
                            </Circle>
                        )}
                        <Stack gap={0} minW={0}>
                            <Text fontFamily="mono" fontSize="xs" color="brand.purpleSoft">
                                #{orderId.slice(0, 8)}
                            </Text>
                            <Heading fontFamily="heading" fontSize="lg" fontWeight="600" color="brand.purple">
                                Detalle del pedido
                            </Heading>
                        </Stack>
                    </HStack>
                    <Circle
                        size="32px"
                        bg="brand.purpleLight"
                        color="brand.purple"
                        cursor="pointer"
                        flexShrink={0}
                        _hover={{ bg: 'brand.pinkLight', color: 'brand.pinkDark' }}
                        onClick={onClose}
                    >
                        <Box as={FiX} boxSize="18px" />
                    </Circle>
                </Flex>

                {/* Cuerpo */}
                <Box flex="1" overflow="auto" px={5} py={5}>
                    {loadingOrder ? (
                        <Flex justify="center" py={16}>
                            <Spinner color="brand.purple" />
                        </Flex>
                    ) : orderError ? (
                        <Box bg="red.50" color="red.700" p={4} borderRadius="md" fontSize="sm">
                            Error al cargar el pedido: {orderError}
                        </Box>
                    ) : order ? (
                        <Stack gap={6}>
                            <HStack justify="space-between">
                                <EstadoBadge status={order.status} />
                                <Text fontSize="sm" color="brand.purpleSoft" fontWeight="600">
                                    {metodoLabel(order.payment_method)}
                                </Text>
                            </HStack>

                            {/* Contacto */}
                            <Stack gap={1}>
                                <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" letterSpacing="0.5px" textTransform="uppercase">
                                    Contacto
                                </Text>
                                <Text fontSize="sm" fontWeight="600" color="brand.purple">
                                    {nombre}
                                </Text>
                                <Text fontSize="xs" color="gray.600">
                                    {order.email}{order.phone ? ` · ${order.phone}` : ''}
                                </Text>
                            </Stack>

                            {/* Envío */}
                            <Stack gap={1}>
                                <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" letterSpacing="0.5px" textTransform="uppercase">
                                    Envío
                                </Text>
                                {addr ? (
                                    <Text fontSize="sm" color="gray.700" lineHeight="1.6">
                                        {addr.street} {addr.number}
                                        {addr.neighborhood ? `, ${addr.neighborhood}` : ''}
                                        <br />
                                        {addr.city}, {addr.state}, {addr.postal_code}
                                    </Text>
                                ) : (
                                    <Text fontSize="sm" color="gray.500">
                                        Sin dirección
                                    </Text>
                                )}
                                {(order.shipping_carrier || order.shipping_service) && (
                                    <Text fontSize="xs" color="brand.purpleSoft">
                                        {order.shipping_carrier}
                                        {order.shipping_carrier && order.shipping_service ? ' · ' : ''}
                                        {order.shipping_service}
                                    </Text>
                                )}
                            </Stack>

                            {/* Productos */}
                            <Stack gap={2}>
                                <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" letterSpacing="0.5px" textTransform="uppercase">
                                    Productos
                                </Text>

                                {loadingItems ? (
                                    <Flex justify="center" py={6}>
                                        <Spinner size="sm" color="brand.purple" />
                                    </Flex>
                                ) : itemsError ? (
                                    <Box bg="red.50" color="red.700" p={3} borderRadius="md" fontSize="xs">
                                        Error al cargar productos: {itemsError}
                                    </Box>
                                ) : (
                                    <Stack gap={3}>
                                        {items.map((it, idx) => {
                                            const img = it.product_variants?.products?.image_urls?.[0] ?? null;
                                            const lineTotal = (it.price_cents || 0) * (it.quantity || 0);
                                            return (
                                                <Flex key={idx} gap={3} align="center">
                                                    <Box
                                                        w="48px"
                                                        h="48px"
                                                        flexShrink={0}
                                                        borderRadius="12px"
                                                        overflow="hidden"
                                                        bg="brand.mintLight"
                                                        display="flex"
                                                        alignItems="center"
                                                        justifyContent="center"
                                                    >
                                                        {img ? (
                                                            <Image src={img} alt={it.product_name} w="full" h="full" objectFit="cover" />
                                                        ) : (
                                                            <Text fontSize="20px">🐾</Text>
                                                        )}
                                                    </Box>
                                                    <Stack gap={0} flex="1" minW={0}>
                                                        <Text fontSize="sm" fontWeight="600" color="brand.purple" truncate>
                                                            {it.product_name}
                                                        </Text>
                                                        <Text fontSize="xs" color="gray.500">
                                                            Talla {it.size} · x{it.quantity}
                                                        </Text>
                                                    </Stack>
                                                    <Text fontSize="sm" fontWeight="700" color="brand.purple" flexShrink={0}>
                                                        {formatPrice(lineTotal)}
                                                    </Text>
                                                </Flex>
                                            );
                                        })}
                                    </Stack>
                                )}
                            </Stack>

                            <Stack gap={2} pt={4} borderTop="1px solid" borderColor="brand.purpleLight">
                                <Flex justify="space-between">
                                    <Text fontSize="sm" color="gray.600">Subtotal</Text>
                                    <Text fontSize="sm" color="gray.700">{formatPrice(order.subtotal_cents)}</Text>
                                </Flex>
                                <Flex justify="space-between">
                                    <Text fontSize="sm" color="gray.600">Envío</Text>
                                    <Text fontSize="sm" color="gray.700">{formatPrice(order.shipping_cents)}</Text>
                                </Flex>
                                <Flex justify="space-between" pt={1}>
                                    <Text fontSize="md" fontWeight="700" color="brand.purple">Total</Text>
                                    <Text fontSize="md" fontWeight="700" color="brand.purple">{formatPrice(order.total_cents)}</Text>
                                </Flex>
                            </Stack>

                            {order.tracking_number && (
                                <Stack gap={1} pt={2}>
                                    <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" letterSpacing="0.5px" textTransform="uppercase">
                                        Número de rastreo
                                    </Text>
                                    <Text fontSize="sm" fontFamily="mono" color="brand.purple" fontWeight="600" wordBreak="break-all">
                                        {order.tracking_number}
                                    </Text>
                                </Stack>
                            )}
                        </Stack>
                    ) : null}
                </Box>

                {mostrarAcciones && (
                    <Box px={5} py={4} borderTop="1px solid" borderColor="brand.purpleLight" flexShrink={0}>
                        {esPendiente && (
                            !confirmando ? (
                                <Button
                                    w="full"
                                    bg="brand.purple"
                                    color="white"
                                    borderRadius="pill"
                                    fontFamily="heading"
                                    fontWeight="600"
                                    _hover={{ bg: 'brand.purpleDark' }}
                                    onClick={() => setConfirmando(true)}
                                >
                                    <Box as={FiCheck} boxSize="18px" mr={2} />
                                    Marcar como pagado
                                </Button>
                            ) : (
                                <Stack gap={2}>
                                    <Text fontSize="sm" color="gray.600" textAlign="center">
                                        ¿Confirmas que el pago fue recibido? Se descontará stock.
                                    </Text>
                                    <HStack gap={2}>
                                        <Button
                                            flex="1"
                                            variant="outline"
                                            borderRadius="pill"
                                            onClick={() => setConfirmando(false)}
                                            disabled={marcando}
                                        >
                                            Cancelar
                                        </Button>
                                        <Button
                                            flex="1"
                                            bg="brand.purple"
                                            color="white"
                                            borderRadius="pill"
                                            _hover={{ bg: 'brand.purpleDark' }}
                                            onClick={handleMarcarPagado}
                                            loading={marcando}
                                        >
                                            Confirmar
                                        </Button>
                                    </HStack>
                                </Stack>
                            )
                        )}

                        {puedeGenerarGuia && (
                            !confirmandoGuia ? (
                                <Button
                                    w="full"
                                    bg="brand.mint"
                                    color="brand.black"
                                    borderRadius="pill"
                                    fontFamily="heading"
                                    fontWeight="600"
                                    _hover={{ bg: 'brand.mintDark' }}
                                    onClick={() => setConfirmandoGuia(true)}
                                >
                                    <Box as={FiTruck} boxSize="18px" mr={2} />
                                    Generar guía de envío
                                </Button>
                            ) : (
                                <Stack gap={2}>
                                    <Text fontSize="sm" color="gray.600" textAlign="center">
                                        Se generará la guía y se gastará saldo de Envíosperros.
                                    </Text>
                                    <HStack gap={2}>
                                        <Button
                                            flex="1"
                                            variant="outline"
                                            borderRadius="pill"
                                            onClick={() => setConfirmandoGuia(false)}
                                            disabled={generandoGuia}
                                        >
                                            Cancelar
                                        </Button>
                                        <Button
                                            flex="1"
                                            bg="brand.mint"
                                            color="brand.purple"
                                            borderRadius="pill"
                                            _hover={{ bg: 'brand.mintDark' }}
                                            onClick={handleGenerarGuia}
                                            loading={generandoGuia}
                                        >
                                            Confirmar
                                        </Button>
                                    </HStack>
                                </Stack>
                            )
                        )}
                    </Box>
                )}
            </Flex>        
        </>
    );
}

export default OrderDetailDrawer;