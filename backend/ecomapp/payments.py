"""
Payment gateway hooks.

Right now every online method (bKash, Nagad, Rocket) works manually: the
customer sends money to the store's number and enters the sender number and
transaction ID at checkout, and staff verify it in the dashboard. Card payment
needs a gateway.

To connect a real gateway later (bKash PGW, Nagad, SSLCommerz, aamarPay…):

1. Subclass ``PaymentGateway`` and implement ``start`` (and ``verify`` for the
   callback), e.g. ``class BkashGateway(PaymentGateway): code = "bkash"``.
2. Add it to ``GATEWAYS`` below.
3. Turn on "Gateway connected" for that payment method in the dashboard.

At checkout, ``start`` is called after the order is created. Return the URL of
the gateway's payment page; the storefront redirects the customer there.
"""


class PaymentGateway:
    code = ""

    def start(self, order, request):
        """Begin a payment for ``order``. Return the gateway's redirect URL."""
        raise NotImplementedError

    def verify(self, request):
        """Handle the gateway callback. Return (order_number, paid: bool, transaction_id)."""
        raise NotImplementedError


# code -> gateway instance, e.g. {"bkash": BkashGateway()}
GATEWAYS = {}


def get_gateway(method):
    """Return the connected gateway for a PaymentMethod, or None."""
    if not method.gateway_enabled:
        return None
    return GATEWAYS.get(method.code)
