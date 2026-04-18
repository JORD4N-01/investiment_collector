from django.shortcuts import render

from dashboard.selectors import get_profile_for_user

from .selectors import get_sidebar_messages


def chat_view(request):
	"""Chat com IA (simulado/hardcoded inicialmente)."""
	profile_label = None
	if request.user.is_authenticated:
		profile_label = get_profile_for_user(user=request.user, session=request.session).get_tipo_display()

	return render(
		request,
		'chat/index.html',
		{
			'messages': get_sidebar_messages(user=request.user, profile_label=profile_label),
			'profile_label': profile_label,
		},
	)
