//Edge Function: procesar-pago-efectivo
//Proceso por el cual generamos el pago mediante OXXO

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { calcularPesoKg, cotizarEnvio } from "../_shared/enviosperros.ts";
import { obtenerUserId } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

Deno.serve(async(req) => {
  if(req.method === "OPTIONS"){
    return new Response("ok",{headers: corsHeaders});
  }

  try{
    const { items, contacto, direccion, envio } = await req.json();
    const userId = await obtenerUserId(req);
    if(!items || items.length === 0){
      return jsonError("El carrito está vacío.", 400);
    }
    if(!contacto?.email || !contacto?.phone || !contacto?.fullName){
      return jsonError("Faltan datos de contacto.", 400);
    }
    if(!direccion || !envio){
      return jsonError("Faltan datos de envío.", 400)
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const variantIds = items.map((it: any) => it.variantId);
    const {data: variantesReales, error: errVariantes} = await supabaseAdmin.from("product_variants")
      .select("id, size, price_cents, stock, weight_grams, products(name)").in("id", variantIds);

    if(errVariantes || !variantesReales){
      console.error("Error al leer variantes: ", errVariantes);
      return jsonError("No se pudieron verificar los productos.", 500);
    }

    const itemsValidados = [];
    let subtotalCents = 0;

    for (const item of items){
      const variante = variantesReales.find((v: any) => v.id === item.variantId);

      if(!variante){
        return jsonError(`Un producto de tu carrito ya no está disponible.`, 409);
      }
      if(variante.stock < item.quantity){
        return jsonError(`No hay suficiente stock de un producto (quedan ${variante.stock})`, 409);
      }

      const precioReal = variante.price_cents;
      subtotalCents += precioReal * item.quantity;

      itemsValidados.push({
        variantId: variante.id,
        productName: variante.products?.name || "Producto",
        size: variante.size,
        priceCents: precioReal,
        weightGrams: variante.weight_grams,
        quantity: item.quantity
      });
    }

    const itemsParaEnvio = itemsValidados.map((it) => ({
      weightGrams: it.weightGrams,
      quantity: it.quantity
    }));
    const pesoKg = calcularPesoKg(itemsParaEnvio);

    const apiKeyEnvios = Deno.env.get("ENVIOSPERROS_API_KEY");
    if(!apiKeyEnvios){
      return jsonError("Falta configurar el servicio de envíos.", 500);
    }

    let opcionesEnvio;
    try{
      opcionesEnvio = await cotizarEnvio(direccion.postal_code, pesoKg, apiKeyEnvios);
    } catch(error){
      console.error("No se pudo revalidar el envío: ", error);
      return jsonError("No pudimos confirmar el costo de envío. Recarga e intenta de nuevo.", 503);
    }

    const opcionElegida = opcionesEnvio.find(
      (op) => op.courier === envio.courier && op.serviceType === envio.serviceType
    );

    if(!opcionElegida){
      return jsonError("La opción de envío ya no esta disponible. Recarga e intenta de nuevo.", 409);
    }

    const enviadoCents = Number(envio.priceCents) || 0;
    const diferencia = Math.abs(opcionElegida.priceCents - enviadoCents);

    if(diferencia > 100){
      console.error(`Envío no coincide. Front: ${enviadoCents}, real: ${opcionElegida.priceCents}, email: ${contacto.email}`);
      return jsonError("El costo de envío cambió. Recarga el carrito para ver el precio actualizado.", 409)
    }

    const shippingCents = opcionElegida.priceCents;
    const totalCents = subtotalCents + shippingCents;
    const totalPesos = totalCents / 100;

    if(totalPesos > 10000){
      return jsonError(
        "El pago en OXXO solo permite montos de hasta $10,000. Elige otro método de pago.",400
      );
    }

    const {data: orden, error: errOrden} = await supabaseAdmin.from("orders")
      .insert({
        email: contacto.email,
        phone: contacto.phone,
        user_id: userId,
        status: "pendiente_pago",
        payment_method: "oxxo",
        subtotal_cents: subtotalCents,
        shipping_cents: shippingCents,
        total_cents: totalCents,
        shipping_address: {...direccion, fullName: contacto.fullName},
        shipping_carrier: envio.courier || null,
        shipping_service: envio.serviceType || null
      }).select("id").single();

    if(errOrden || !orden){
      console.error("Error al crear la orden: ", errOrden);
      return jsonError("No se pudo crear el pedido.", 500);
    }

    const renglones = itemsValidados.map((it) => ({
      order_id: orden.id,
      variant_id: it.variantId,
      product_name: it.productName,
      size: it.size,
      price_cents: it.priceCents,
      quantity: it.quantity
    }));

    const { error: errItems } = await supabaseAdmin.from("order_items").insert(renglones);

    if(errItems){
      console.error("Error al crear renglones: ", errItems);
      return jsonError("No se pudo registrar el detalle del pedido.", 500);
    }

    const accessToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    if(!accessToken){
      return jsonError("Falta configurar Mercado Pago.", 500);
    }

    const partesNombre = contacto.fullName.trim().split(" ");
    const firstName = partesNombre[0] || "Cliente";
    const lastName = partesNombre.slice(1).join(" ") || "PerroBoutique";
    const expiracion = new Date();
    expiracion.setDate(expiracion.getDate() + 3);

    const paymentBody = {
      transaction_amount: totalPesos,
      description: `Pedido La PerroBoutique #${String(orden.id).slice(0, 8)}`,
      payment_method_id: "oxxo",
      external_reference: orden.id,
      date_of_expiration: expiracion.toISOString(),
      notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/webhook-pago`,
      payer:{
        email: contacto.email,
        first_name: firstName,
        last_name: lastName,
        identification: {
          type: "CURP",
          number: "XEXX010101HNEXXXA4"
        }
      }
    };

    const idempotencyKey = `order-oxxo-${orden.id}`;

    const mpRes = await fetch("https://api.mercadopago.com/v1/payments",{
      method: "POST",
      headers:{
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`,
        "X-Idempotency-Key": idempotencyKey
      },
      body: JSON.stringify(paymentBody)
    });

    const pagoData = await mpRes.json();

    if(!mpRes.ok){
      console.error("Error de Mercado Pago (OXXO): ", mpRes.status, pagoData);

      const {error: errFallido} = await supabaseAdmin.from("orders")
        .update({ status: "pago_fallido"}).eq("id", orden.id);

      if(errFallido){
        console.error("No se pudo marcar la orden OXXO como pago_fallido: ", errFallido);
      }
      return jsonError(
        pagoData?.message || "No se pudo generar la ficha de OXXO. Intenta de nuevo.", 502
      );
    }

    const detalles = pagoData?.transaction_details || {};
    const voucherUrl = detalles.external_resource_url || null;
    const referencia = detalles.verification_code || null;
    const barcodeContent = pagoData?.barcode?.content || null;
    const fechaExpiracion = pagoData?.date_of_expiration || null;

    const {error: errDatosOxxo} = await supabaseAdmin.from("orders")
      .update({
        mp_payment_id: String(pagoData.id),
        oxxo_referencia: referencia,
        oxxo_expira_at: fechaExpiracion
      }).eq("id", orden.id);
    if(errDatosOxxo){
      console.error("No se guardó mp_payment_id (OXXO): ", orden.id, errDatosOxxo);
    }

    return new Response(
      JSON.stringify({
        status: pagoData.status,
        statusDetail: pagoData.status_detail,
        orderId: orden.id,
        paymentId: pagoData.id,
        voucherUrl,
        referencia,
        barcodeContent,
        fechaExpiracion,
        montoCents: totalCents
      }),
      {status: 200, headers:{ ...corsHeaders, "Content-Type": "application/json"}}
    );
  } catch(error){
    console.error("Error inesperdo en procesar-pago-efectivo: ", error);
    return jsonError("Ocurrió un error al generar tu ficha de pago.", 500);
  }
});

function jsonError(mensaje: string, status: number){
  return new Response(
    JSON.stringify({ error: mensaje}),
    {status, headers: {...corsHeaders, "Content-Type": "application/json"}}
  );
}